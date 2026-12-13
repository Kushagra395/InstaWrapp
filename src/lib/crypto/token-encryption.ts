import "server-only";
import crypto from "node:crypto";
import { assertServerOnly, getServerEnv } from "@/config";
import { AppError } from "@/lib/utils";

const ALGORITHM = "aes-256-gcm";
const KEY_BYTES = 32;
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

export interface EncryptedTokenPayload {
  readonly encryptedAccessToken: string;
  readonly encryptionIv: string;
  readonly encryptionAuthTag: string;
  readonly keyVersion: number;
}

export interface EncryptionKeyring {
  readonly activeVersion: number;
  readonly keys: ReadonlyMap<number, Buffer>;
}

/**
 * Parses a 32-byte symmetric key supplied as 64 hex characters or base64.
 * Rejects weak, truncated, or malformed keys.
 */
export function parseEncryptionKeyMaterial(rawKey: string): Buffer {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    throw new AppError(
      "Encryption key cannot be empty.",
      "INVALID_ENCRYPTION_KEY",
      500,
    );
  }

  let decoded: Buffer;
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    decoded = Buffer.from(trimmed, "hex");
  } else if (/^[A-Za-z0-9+/=]{43,44}$/.test(trimmed)) {
    decoded = Buffer.from(trimmed, "base64");
  } else {
    throw new AppError(
      "TOKEN_ENCRYPTION_KEY must be a 32-byte key encoded as 64 hex chars or base64.",
      "INVALID_ENCRYPTION_KEY",
      500,
    );
  }

  if (decoded.length !== KEY_BYTES) {
    throw new AppError(
      `Encryption key must decode to ${KEY_BYTES} bytes (got ${decoded.length}).`,
      "INVALID_ENCRYPTION_KEY",
      500,
    );
  }

  return decoded;
}

/**
 * Loads the active encryption keyring from server environment variables.
 */
export function resolveEnvEncryptionKeyring(): EncryptionKeyring {
  assertServerOnly("resolveEnvEncryptionKeyring()");
  const env = getServerEnv();

  if (!env.TOKEN_ENCRYPTION_KEY) {
    throw new AppError(
      "TOKEN_ENCRYPTION_KEY is not configured.",
      "MISSING_ENCRYPTION_KEY",
      500,
    );
  }

  const key = parseEncryptionKeyMaterial(env.TOKEN_ENCRYPTION_KEY);
  const keys = new Map<number, Buffer>([[env.TOKEN_ENCRYPTION_KEY_VERSION, key]]);

  return {
    activeVersion: env.TOKEN_ENCRYPTION_KEY_VERSION,
    keys,
  };
}

/**
 * Encrypts a sensitive OAuth token using AES-256-GCM with a fresh random 96-bit IV.
 */
export function encryptToken(
  plaintext: string,
  keyring: EncryptionKeyring = resolveEnvEncryptionKeyring(),
): EncryptedTokenPayload {
  assertServerOnly("encryptToken()");

  if (!plaintext) {
    throw new AppError(
      "Cannot encrypt an empty token.",
      "INVALID_TOKEN_INPUT",
      400,
    );
  }

  const key = keyring.keys.get(keyring.activeVersion);
  if (!key || key.length !== KEY_BYTES) {
    throw new AppError(
      `Active encryption key version ${keyring.activeVersion} is invalid or missing.`,
      "INVALID_ENCRYPTION_KEY",
      500,
    );
  }

  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_BYTES,
  });

  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return {
    encryptedAccessToken: ciphertext.toString("base64"),
    encryptionIv: iv.toString("base64"),
    encryptionAuthTag: authTag.toString("base64"),
    keyVersion: keyring.activeVersion,
  };
}

/**
 * Decrypts and authenticates an AES-256-GCM encrypted token payload.
 */
export function decryptToken(
  payload: EncryptedTokenPayload,
  keyring: EncryptionKeyring = resolveEnvEncryptionKeyring(),
): string {
  assertServerOnly("decryptToken()");

  const key = keyring.keys.get(payload.keyVersion);
  if (!key || key.length !== KEY_BYTES) {
    throw new AppError(
      `Encryption key version ${payload.keyVersion} is unavailable.`,
      "UNKNOWN_KEY_VERSION",
      500,
    );
  }

  const iv = Buffer.from(payload.encryptionIv, "base64");
  const authTag = Buffer.from(payload.encryptionAuthTag, "base64");
  const ciphertext = Buffer.from(payload.encryptedAccessToken, "base64");

  if (iv.length !== IV_BYTES || authTag.length !== AUTH_TAG_BYTES) {
    throw new AppError(
      "Malformed encrypted token metadata.",
      "TOKEN_DECRYPTION_FAILED",
      500,
    );
  }

  try {
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
      authTagLength: AUTH_TAG_BYTES,
    });
    decipher.setAuthTag(authTag);

    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    return plaintext.toString("utf8");
  } catch {
    throw new AppError(
      "Failed to decrypt or authenticate token payload.",
      "TOKEN_DECRYPTION_FAILED",
      500,
    );
  }
}
