import type { WrappedReportMetadata } from "@/types";

/**
 * Database persistence module boundary.
 *
 * Scope for Chunk 1: repository contracts only.
 * Database driver, schema migrations, and query implementations belong to a
 * dedicated later chunk.
 */

export interface DatabaseClientPort {
  isConfigured(): boolean;
}

export interface WrappedReportRepository {
  findByReportId(reportId: string): Promise<WrappedReportMetadata | null>;
  saveMetadata(report: WrappedReportMetadata): Promise<void>;
}
