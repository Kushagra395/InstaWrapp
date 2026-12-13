import "server-only";
import crypto from "node:crypto";
import { assertServerOnly, requireAuthSecret } from "@/config";

const TOKEN_BYTES = 32;

/**
 * Generates a cryptographically secure random opaque token (256-bit).
 */
export function generateOpaqueToken(): string {
  assertServerOnly("generateOpaqueToken()");
  return crypto.randomBytes(TOKEN_BYTES).toString("base64url");
}

/**
 * Computes a domain-separated HMAC-SHA256 digest of an opaque token so raw
 * session or magic-link tokens are never stored in PostgreSQL.
 */
export function hashOpaqueToken(
  rawToken: string,
  purpose: "session" | "magic-link",
  secret: string = requireAuthSecret(),
): string {
  assertServerOnly("hashOpaqueToken()");
  return crypto
    .createHmac("sha256", secret)
    .update(`${purpose}:${rawToken}`)
    .digest("hex");
}
