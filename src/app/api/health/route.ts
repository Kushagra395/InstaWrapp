import { NextResponse } from "next/server";
import { getServerEnv, siteConfig } from "@/config";
import { checkDatabaseHealth } from "@/lib/db";

/**
 * Application and Neon PostgreSQL health-check endpoint.
 * Never exposes connection strings, credentials, or internal stack traces.
 */
export async function GET() {
  const env = getServerEnv();
  const database = await checkDatabaseHealth();
  const healthy = database.status === "connected";

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      service: siteConfig.name,
      environment: env.NODE_ENV,
      database: {
        status: database.status,
        latencyMs: database.latencyMs,
      },
    },
    { status: healthy ? 200 : 503 },
  );
}
