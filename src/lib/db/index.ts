import type { WrappedReportMetadata } from "@/types";

export {
  checkDatabaseHealth,
  disconnectDatabase,
  getPrismaClient,
  prisma,
} from "./prisma";
export type { DatabaseHealthStatus } from "./prisma";

/**
 * Database repository boundary contracts for upcoming Wrapped report features.
 */
export interface DatabaseClientPort {
  isConfigured(): boolean;
}

export interface WrappedReportRepository {
  findByReportId(reportId: string): Promise<WrappedReportMetadata | null>;
  saveMetadata(report: WrappedReportMetadata): Promise<void>;
}
