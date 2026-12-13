import type {
  AnalyticsMetricResult,
  InstagramInteractionRecord,
  InstagramMediaItem,
  WrappedReportMetadata,
  WrappedTimeframe,
} from "@/types";

/**
 * Analytics calculation engine boundary.
 *
 * Pure, deterministic statistical functions for annual Wrapped insights
 * (posting cadence, top engagement windows, interaction totals) belong here.
 */

export interface AnalyticsPipelineInput {
  readonly timeframe: WrappedTimeframe;
  readonly media: readonly InstagramMediaItem[];
  readonly interactions: readonly InstagramInteractionRecord[];
}

export interface AnalyticsPipelineOutput {
  readonly metadata: WrappedReportMetadata;
  readonly metrics: readonly AnalyticsMetricResult[];
}

export interface AnalyticsCalculatorPort {
  compute(input: AnalyticsPipelineInput): AnalyticsPipelineOutput;
}
