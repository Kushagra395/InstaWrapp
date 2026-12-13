/**
 * Shared domain contracts representing normalized Instagram activity records.
 * Concrete ingestion and mapping logic will be implemented in later chunks.
 */

export type InstagramMediaType = "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM" | "REEL";

export interface InstagramAccountSummary {
  readonly accountId: string;
  readonly username: string;
  readonly displayName?: string;
}

export interface InstagramMediaItem {
  readonly id: string;
  readonly mediaType: InstagramMediaType;
  readonly timestampIso: string;
  readonly caption?: string;
  readonly likeCount?: number;
  readonly commentCount?: number;
}

export interface InstagramInteractionRecord {
  readonly id: string;
  readonly kind: "like" | "comment" | "story_reply" | "direct_message";
  readonly targetAccount?: string;
  readonly occurredAtIso: string;
}

export interface InstagramExportManifest {
  readonly source: "official_api" | "user_archive";
  readonly exportedAtIso: string;
  readonly filesDetected: readonly string[];
}
