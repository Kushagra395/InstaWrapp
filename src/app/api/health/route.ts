import { NextResponse } from "next/server";
import { getServerEnv, siteConfig } from "@/config";

/**
 * Minimal runtime health-check route for verifying Next.js App Router API
 * execution and Zod-validated environment configuration.
 */
export async function GET() {
  const env = getServerEnv();

  return NextResponse.json({
    status: "ok",
    service: siteConfig.name,
    environment: env.NODE_ENV,
  });
}
