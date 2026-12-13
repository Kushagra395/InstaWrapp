import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { assertServerOnly, getServerEnv, requireDatabaseUrl } from "@/config";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  __instawrappPool?: Pool;
  __instawrappPrisma?: PrismaClient;
};

function createPool(): Pool {
  assertServerOnly("Prisma Pool");
  const connectionString = requireDatabaseUrl();

  return new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 30_000,
    keepAlive: true,
  });
}

function createPrismaClient(): PrismaClient {
  assertServerOnly("PrismaClient");
  const pool = globalForPrisma.__instawrappPool ?? createPool();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.__instawrappPool = pool;
  }

  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

/**
 * Lazily-initialized singleton Prisma client backed by Neon PostgreSQL via
 * `@prisma/adapter-pg`.
 */
export function getPrismaClient(): PrismaClient {
  assertServerOnly("getPrismaClient()");
  if (!globalForPrisma.__instawrappPrisma) {
    globalForPrisma.__instawrappPrisma = createPrismaClient();
  }
  return globalForPrisma.__instawrappPrisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export interface DatabaseHealthStatus {
  readonly status: "connected" | "not_configured" | "error";
  readonly latencyMs: number | null;
  readonly message?: string;
}

/**
 * Executes a minimal `SELECT 1` probe against Neon PostgreSQL without exposing
 * connection strings or credentials.
 */
export async function checkDatabaseHealth(): Promise<DatabaseHealthStatus> {
  assertServerOnly("checkDatabaseHealth()");
  const env = getServerEnv();

  if (!env.DATABASE_URL) {
    return {
      status: "not_configured",
      latencyMs: null,
      message: "DATABASE_URL is not configured.",
    };
  }

  const startedAt = performance.now();
  try {
    await getPrismaClient().$queryRaw`SELECT 1`;
    return {
      status: "connected",
      latencyMs: Math.round(performance.now() - startedAt),
    };
  } catch {
    return {
      status: "error",
      latencyMs: Math.round(performance.now() - startedAt),
      message: "Database connectivity check failed.",
    };
  }
}

/**
 * Cleanly closes underlying PostgreSQL pool connections (for CLI/test teardown).
 */
export async function disconnectDatabase(): Promise<void> {
  if (globalForPrisma.__instawrappPrisma) {
    await globalForPrisma.__instawrappPrisma.$disconnect();
    globalForPrisma.__instawrappPrisma = undefined;
  }
  if (globalForPrisma.__instawrappPool) {
    await globalForPrisma.__instawrappPool.end();
    globalForPrisma.__instawrappPool = undefined;
  }
}
