# InstaWrapp — Unified Data Model & Provenance System

Both **Method A (Official Instagram OAuth)** and **Method B (Instagram Data Export ZIP)** are ingested via separate source adapters and mapped into one canonical, provenance-tracked domain model.

This ensures the analytics engine never guesses missing fields, never blends unverified estimates with official counts, and always explains *where* every number came from.

---

## 1. Normalized Activity Model

Every discrete event extracted from either OAuth or a ZIP archive is normalized into a `NormalizedActivity` record before analytics run.

```typescript
export type IngestionSourceType = "OAUTH_INSTAGRAM" | "OAUTH_FACEBOOK" | "ZIP_ARCHIVE";

export type ActivityType =
  | "POST_PUBLISHED"
  | "REEL_PUBLISHED"
  | "STORY_PUBLISHED"
  | "LIKE_GIVEN"
  | "COMMENT_LIKED"
  | "COMMENT_MADE"
  | "VIDEO_WATCHED"          // Only when verified watch-log JSON exists
  | "FOLLOW_CREATED";

export interface NormalizedActivity {
  readonly id: string;                  // Internal UUID
  readonly userId: string;
  readonly igAccountId?: string;        // Linked InstagramAccount if known
  readonly importSessionId: string;     // Links back to ImportSession
  readonly source: IngestionSourceType;
  readonly activityType: ActivityType;
  readonly occurredAt: string;          // UTC ISO-8601 timestamp
  readonly reportingYear: number;       // Derived UTC/user-timezone year
  readonly mediaRecordId?: string;      // Optional FK to normalized MediaRecord
  readonly sourceRefHash: string;       // Deterministic SHA-256 deduplication key
  readonly sourceFileOrEndpoint: string;// e.g. "liked_posts.json" or "GET /me/media"
  readonly metadata: NormalizedActivityMetadata;
}
```

### 1.1 Deduplication Key (`sourceRefHash`)
Because a user can upload multiple ZIP exports over time or connect **both** OAuth and a ZIP export for the same year, duplicate events must be prevented:
- **OAuth media:** `sha256("OAUTH:" + igUserId + ":" + igMediaId + ":" + activityType)`
- **ZIP archive records:** `sha256("ZIP:" + userId + ":" + activityType + ":" + occurredAtEpoch + ":" + canonicalTargetIdentifier)`
- Stored with a unique database constraint per `(userId, sourceRefHash)` (or scoped per account/year policy) so re-imports are idempotent.

### 1.2 Safe Metadata Policy (`metadata` JSONB)
`NormalizedActivityMetadata` explicitly excludes raw private DM text, email addresses, phone numbers, and raw OAuth tokens. Allowed fields are strictly typed per activity:
- `mediaType?: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM" | "REEL" | "STORY"`
- `targetUsername?: string` (for outbound likes/comments/follows/watched creators when present)
- `captionLength?: number` (derived metric; avoids storing unnecessarily large raw text if not needed)
- `commentCharCount?: number`
- `durationSeconds?: number` (only if explicitly supplied by a verified source; never estimated)
- `genreTag?: string` (reserved for future verified topic/genre enrichment)

---

## 2. Normalized Media & Insights Model

Published content (posts, Reels, Stories) also carries performance counters that differ from timestamped interaction events:

```typescript
export interface NormalizedMediaRecord {
  readonly id: string;
  readonly userId: string;
  readonly igAccountId?: string;
  readonly importSessionId: string;
  readonly source: IngestionSourceType;
  readonly externalMediaId?: string;    // Instagram Graph API media ID (OAuth)
  readonly archiveAssetRef?: string;    // Relative media path in ZIP (not raw binary)
  readonly mediaType: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM" | "REEL" | "STORY";
  readonly publishedAt: string;         // UTC ISO-8601
  readonly reportingYear: number;
  readonly likeCount?: number;          // OAuth only
  readonly commentCount?: number;       // OAuth only
  readonly viewsCount?: number;         // OAuth Insights (`views`)
  readonly reachCount?: number;         // OAuth Insights (`reach`)
  readonly savedCount?: number;         // OAuth Insights (`saved`, when supported)
  readonly shareCount?: number;         // OAuth Insights (`shares`, when supported)
}
```

---

## 3. Metric Provenance & Availability Status System

Every computed statistic displayed in a Wrapped report is stored and served as an `AnalyticsMetricEnvelope`, never as a bare number.

### 3.1 Availability Status Enum

| Status | Meaning | UI & Report Behavior |
| :--- | :--- | :--- |
| `AVAILABLE` | Metric computed cleanly from a complete, verified data source for the reporting period. | Rendered as a primary Wrapped card / metric. |
| `PARTIALLY_AVAILABLE` | Metric computed, but source has known gaps (e.g., partial year ZIP export, or OAuth Stories missing historical items > 24h, or Insights lookback cutoff). | Rendered with an explicit caveat badge explaining scope/coverage. |
| `UNAVAILABLE` | Requested data source does not expose this signal (e.g., `views`/`reach` for ZIP-only Personal accounts, or `time_spent` when no device/export source supplies it). | Card omitted or marked transparently as unsupported for this source — **never zero-filled as `0`**. |
| `NOT_REQUESTED` | Source supports the metric, but the user did not grant the required OAuth scope (e.g., `instagram_business_manage_insights`) or omitted that category from their ZIP export. | Displays an optional upgrade prompt ("Grant Insights permission" or "Re-export with Likes included"). |
| `REQUIRES_ADDITIONAL_DATA` | Metric requires combining sources (e.g., outbound likes from ZIP + reach from OAuth) or requires a future authorized integration (e.g., screen-time / viewing duration). | Explains which additional source unlocks this card. |

### 3.2 Confidence / Verification Status

| Verification Level | Description |
| :--- | :--- |
| `OFFICIAL_API` | Directly fetched from Meta's documented Graph API (`graph.instagram.com` / `graph.facebook.com`). |
| `OFFICIAL_USER_EXPORT` | Parsed and Zod-validated from user-supplied Instagram Accounts Center JSON archive. |
| `DERIVED_COMPUTED` | Deterministic aggregation derived strictly from `OFFICIAL_API` or `OFFICIAL_USER_EXPORT` records (e.g., most active hour, monthly totals). |
| `EXPERIMENTAL_UNVERIFIED` | Reserved for optional inferred/log files whose schema varies across Meta exports (e.g., `videos_watched.json`, `ads_interests.json`); excluded from core verified totals unless explicitly opted in. |

### 3.3 Metric Envelope Contract

```typescript
export interface AnalyticsMetricEnvelope<TValue = unknown> {
  readonly metricKey: string;               // e.g. "total_likes_given", "total_reach"
  readonly label: string;
  readonly reportingYear: number;
  readonly value: TValue | null;            // Strictly null when UNAVAILABLE / NOT_REQUESTED
  readonly unit?: string;                   // e.g. "posts", "likes", "views", "minutes"
  readonly availability:
    | "AVAILABLE"
    | "PARTIALLY_AVAILABLE"
    | "UNAVAILABLE"
    | "NOT_REQUESTED"
    | "REQUIRES_ADDITIONAL_DATA";
  readonly source:
    | "OAUTH_API"
    | "OAUTH_INSIGHTS"
    | "ZIP_EXPORT"
    | "COMBINED_VERIFIED"
    | "DEVICE_DATA_SOURCE"                  // Future authorized screen-time source
    | "NONE";
  readonly verification:
    | "OFFICIAL_API"
    | "OFFICIAL_USER_EXPORT"
    | "DERIVED_COMPUTED"
    | "EXPERIMENTAL_UNVERIFIED";
  readonly coverageNote?: string;           // Human-readable explanation of gaps or provenance
  readonly lastUpdatedAt: string;           // UTC ISO-8601
}
```

---

## 4. Source Precedence & Conflict Resolution

When a user connects **both** Method A (OAuth) and Method B (ZIP) for the same reporting year:
1. **Published Media Counts (`POST_PUBLISHED`, `REEL_PUBLISHED`):**
   - Prefer `OAUTH_API` for exact live published state + `like_count` / `comments_count` / `views` / `reach`, merged with `ZIP_EXPORT` only for archived/historical posts missing from API pagination (deduplicated by timestamp/media type or explicit user resolution, keeping provenance clear).
2. **Stories (`STORY_PUBLISHED`):**
   - Prefer `ZIP_EXPORT` (`stories.json`) because official APIs do not return expired historical Stories.
3. **Outbound Interactions (`LIKE_GIVEN`, `COMMENT_MADE`):**
   - Strictly `ZIP_EXPORT` (official APIs do not expose outbound user likes/comments).
4. **Performance Insights (`views`, `reach`, `likes_received`):**
   - Strictly `OAUTH_INSIGHTS` / `OAUTH_API`.
5. **Time Spent (`time_spent_minutes`):**
   - Marked `UNAVAILABLE` / `REQUIRES_ADDITIONAL_DATA` unless a separately authorized device/screen-time source is connected in a future phase. **Never inferred from like timestamps.**
