/**
 * Shared domain contracts for annual Wrapped analytics calculations and reports.
 * Actual calculation pipelines will be implemented in future chunks.
 */

export interface WrappedTimeframe {
  readonly year: number;
  readonly startIso: string;
  readonly endIso: string;
}

export interface AnalyticsMetricResult<TValue = number> {
  readonly key: string;
  readonly label: string;
  readonly value: TValue;
  readonly unit?: string;
}

export type WrappedSectionStatus = "pending" | "ready" | "unavailable";

export interface WrappedReportMetadata {
  readonly reportId: string;
  readonly accountUsername: string;
  readonly timeframe: WrappedTimeframe;
  readonly generatedAtIso: string;
  readonly status: WrappedSectionStatus;
}
