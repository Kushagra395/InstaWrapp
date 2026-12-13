import { z } from "zod";

/**
 * Schema for public client-safe environment variables (`NEXT_PUBLIC_*`).
 */
const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("InstaWrapp"),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
});

/**
 * Schema for server-only environment variables.
 * Future integration secrets remain optional during foundation setup so
 * local builds and checks succeed without fake credentials.
 */
const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  AUTH_SECRET: z.string().min(1).optional(),
  INSTAGRAM_CLIENT_ID: z.string().min(1).optional(),
  INSTAGRAM_CLIENT_SECRET: z.string().min(1).optional(),
  INSTAGRAM_REDIRECT_URI: z.url().optional(),
  DATABASE_URL: z.string().min(1).optional(),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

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
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must only be called on the server.");
  }

  return serverEnvSchema.parse({
    NODE_ENV: process.env.NODE_ENV || undefined,
    AUTH_SECRET: process.env.AUTH_SECRET || undefined,
    INSTAGRAM_CLIENT_ID: process.env.INSTAGRAM_CLIENT_ID || undefined,
    INSTAGRAM_CLIENT_SECRET: process.env.INSTAGRAM_CLIENT_SECRET || undefined,
    INSTAGRAM_REDIRECT_URI: process.env.INSTAGRAM_REDIRECT_URI || undefined,
    DATABASE_URL: process.env.DATABASE_URL || undefined,
  });
}
