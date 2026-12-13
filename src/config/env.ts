import { z } from "zod";
import { AppError } from "@/lib/utils";

/**
 * Schema for public client-safe environment variables (`NEXT_PUBLIC_*`).
 */
const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("InstaWrapp"),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
});

/**
 * Schema for server-only environment variables.
 * Variables tied to optional or upcoming providers remain optional at schema
 * parse time and are strictly asserted by dedicated runtime helpers.
 */
const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.string().min(1).optional(),
  DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
  AUTH_SECRET: z.string().min(32).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(3).optional(),
  TOKEN_ENCRYPTION_KEY: z.string().min(1).optional(),
  TOKEN_ENCRYPTION_KEY_VERSION: z.coerce.number().int().positive().default(1),
  INSTAGRAM_CLIENT_ID: z.string().min(1).optional(),
  INSTAGRAM_CLIENT_SECRET: z.string().min(1).optional(),
  INSTAGRAM_REDIRECT_URI: z.url().optional(),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Guards server-only execution at runtime.
 */
export function assertServerOnly(context = "Server module"): void {
  if (typeof window !== "undefined") {
    throw new AppError(
      `${context} must only execute on the server.`,
      "SERVER_ONLY_VIOLATION",
      500,
    );
  }
}

/**
 * Parses and validates client-exposed environment variables.
 */
export function getClientEnv(): ClientEnv {
  return clientEnvSchema.parse({
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || undefined,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  });
}

/**
 * Parses and validates server-side environment variables.
 * Throws a descriptive ZodError if any provided variable is malformed.
 */
export function getServerEnv(): ServerEnv {
  assertServerOnly("getServerEnv()");

  return serverEnvSchema.parse({
    NODE_ENV: process.env.NODE_ENV || undefined,
    DATABASE_URL: process.env.DATABASE_URL || undefined,
    DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED || undefined,
    AUTH_SECRET: process.env.AUTH_SECRET || undefined,
    RESEND_API_KEY: process.env.RESEND_API_KEY || undefined,
    EMAIL_FROM: process.env.EMAIL_FROM || undefined,
    TOKEN_ENCRYPTION_KEY: process.env.TOKEN_ENCRYPTION_KEY || undefined,
    TOKEN_ENCRYPTION_KEY_VERSION:
      process.env.TOKEN_ENCRYPTION_KEY_VERSION || undefined,
    INSTAGRAM_CLIENT_ID: process.env.INSTAGRAM_CLIENT_ID || undefined,
    INSTAGRAM_CLIENT_SECRET: process.env.INSTAGRAM_CLIENT_SECRET || undefined,
    INSTAGRAM_REDIRECT_URI: process.env.INSTAGRAM_REDIRECT_URI || undefined,
  });
}

/**
 * Normalizes a Neon PostgreSQL connection string for `node-postgres` (`pg`):
 * - Removes `channel_binding=require` which hangs against PgBouncer `-pooler`
 *   endpoints in `pg` / `pg-connection-string`.
 * - Upgrades `sslmode=require` to `sslmode=verify-full` to preserve strict TLS
 *   verification without deprecation warnings.
 */
export function normalizeNeonConnectionString(rawUrl: string): string {
  const parsed = new URL(rawUrl);
  parsed.searchParams.delete("channel_binding");
  if (parsed.searchParams.get("sslmode") === "require") {
    parsed.searchParams.set("sslmode", "verify-full");
  }
  return parsed.toString();
}

/**
 * Returns a normalized runtime `DATABASE_URL` or throws a structured error.
 */
export function requireDatabaseUrl(): string {
  const env = getServerEnv();
  if (!env.DATABASE_URL) {
    throw new AppError(
      "DATABASE_URL is not configured in environment variables.",
      "MISSING_DATABASE_URL",
      500,
    );
  }
  return normalizeNeonConnectionString(env.DATABASE_URL);
}

/**
 * Returns `AUTH_SECRET` or throws when authentication signing is invoked
 * without a secret configured.
 */
export function requireAuthSecret(): string {
  const env = getServerEnv();
  if (!env.AUTH_SECRET) {
    throw new AppError(
      "AUTH_SECRET is not configured. Set at least 32 characters in .env.local.",
      "MISSING_AUTH_SECRET",
      500,
    );
  }
  return env.AUTH_SECRET;
}
