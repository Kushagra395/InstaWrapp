import assert from "node:assert/strict";
import crypto from "node:crypto";
import { describe, it } from "node:test";
import {
  decryptToken,
  encryptToken,
  parseEncryptionKeyMaterial,
  type EncryptionKeyring,
} from "@/lib/crypto";
import { AppError } from "@/lib/utils";

function makeKeyring(version = 1): EncryptionKeyring {
  return {
    activeVersion: version,
    keys: new Map([[version, crypto.randomBytes(32)]]),
  };
}

describe("Token Encryption (AES-256-GCM)", () => {
  it("encrypts and decrypts a token round-trip with random IVs", () => {
    const keyring = makeKeyring(1);
    const secretToken = "IG_TEST_TOKEN_SAMPLE_PAYLOAD_12345";

    const first = encryptToken(secretToken, keyring);
    const second = encryptToken(secretToken, keyring);

    assert.equal(first.keyVersion, 1);
    assert.notEqual(first.encryptedAccessToken, secretToken);
    assert.notEqual(first.encryptionIv, second.encryptionIv);
    assert.notEqual(first.encryptedAccessToken, second.encryptedAccessToken);

    assert.equal(decryptToken(first, keyring), secretToken);
    assert.equal(decryptToken(second, keyring), secretToken);
  });

  it("supports key rotation across key versions", () => {
    const keyV1 = crypto.randomBytes(32);
    const keyV2 = crypto.randomBytes(32);

    const encryptedWithV1 = encryptToken("legacy-token", {
      activeVersion: 1,
      keys: new Map([[1, keyV1]]),
    });

    const rotatedKeyring: EncryptionKeyring = {
      activeVersion: 2,
      keys: new Map([
        [1, keyV1],
        [2, keyV2],
      ]),
    };

    assert.equal(decryptToken(encryptedWithV1, rotatedKeyring), "legacy-token");

    const encryptedWithV2 = encryptToken("fresh-token", rotatedKeyring);
    assert.equal(encryptedWithV2.keyVersion, 2);
    assert.equal(decryptToken(encryptedWithV2, rotatedKeyring), "fresh-token");
  });

  it("rejects invalid encryption key formats and lengths", () => {
    assert.throws(
      () => parseEncryptionKeyMaterial(""),
      (err: unknown) =>
        err instanceof AppError && err.code === "INVALID_ENCRYPTION_KEY",
    );
    assert.throws(
      () => parseEncryptionKeyMaterial("too-short-key"),
      (err: unknown) =>
        err instanceof AppError && err.code === "INVALID_ENCRYPTION_KEY",
    );
    assert.throws(
      () => parseEncryptionKeyMaterial("ab".repeat(16)), // 16 bytes instead of 32
      (err: unknown) =>
        err instanceof AppError && err.code === "INVALID_ENCRYPTION_KEY",
    );
  });

  it("rejects tampered ciphertext, tampered auth tags, and wrong keys", () => {
    const keyring = makeKeyring(1);
    const wrongKeyring = makeKeyring(1);
    const payload = encryptToken("sensitive-oauth-token", keyring);

    assert.throws(
      () => decryptToken(payload, wrongKeyring),
      (err: unknown) =>
        err instanceof AppError && err.code === "TOKEN_DECRYPTION_FAILED",
    );

    const tamperedTag = {
      ...payload,
      encryptionAuthTag: crypto.randomBytes(16).toString("base64"),
    };
    assert.throws(
      () => decryptToken(tamperedTag, keyring),
      (err: unknown) =>
        err instanceof AppError && err.code === "TOKEN_DECRYPTION_FAILED",
    );

    const unknownVersion = { ...payload, keyVersion: 99 };
    assert.throws(
      () => decryptToken(unknownVersion, keyring),
      (err: unknown) =>
        err instanceof AppError && err.code === "UNKNOWN_KEY_VERSION",
    );

    assert.throws(
      () => encryptToken("", keyring),
      (err: unknown) =>
        err instanceof AppError && err.code === "INVALID_TOKEN_INPUT",
    );
  });
});
