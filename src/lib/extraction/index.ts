import type { InstagramExportManifest } from "@/types";

/**
 * Data extraction module boundary.
 *
 * Responsible in future chunks for extracting authorized Instagram archives
 * (e.g., ZIP export payloads) or orchestrating API data collection jobs.
 */

export type ExtractionSource =
  | { readonly kind: "archive"; readonly fileName: string; readonly byteSize: number }
  | { readonly kind: "api"; readonly accountId: string };

export interface ExtractionResult {
  readonly manifest: InstagramExportManifest;
  readonly rawEntries: Readonly<Record<string, unknown>>;
}

export interface ExtractorPort {
  extract(source: ExtractionSource): Promise<ExtractionResult>;
}
