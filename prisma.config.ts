import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

// Load Next.js local environment first without modifying .env.local
const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
} else {
  dotenv.config();
}

function getMigrationConnectionUrl(): string {
  const rawUrl =
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error(
      "DATABASE_URL_UNPOOLED or DATABASE_URL must be set for Prisma CLI operations.",
    );
  }
  const parsed = new URL(rawUrl);
  parsed.searchParams.delete("channel_binding");
  if (!parsed.searchParams.has("connect_timeout")) {
    parsed.searchParams.set("connect_timeout", "30");
  }
  return parsed.toString();
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: getMigrationConnectionUrl(),
  },
});
