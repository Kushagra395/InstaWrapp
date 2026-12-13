# InstaWrapp — Backend & Analytics Architecture

This document defines the modular backend architecture (**Task 2**) and deterministic analytics calculation plan (**Task 5**) for **InstaWrapp**, unifying **Method A (Official Instagram OAuth)** and **Method B (Instagram Data Export ZIP)** into a single processing pipeline.

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
    Client["Next.js Frontend (App Router UI)"]

    subgraph API["API Gateway / Route Handlers (src/app/api/)"]
        AuthAPI["Auth & Session Routes"]
        OAuthAPI["Instagram OAuth Routes"]
        ImportAPI["ZIP Import & Status Routes"]
        WrappedAPI["Analytics, Wrapped & Deletion Routes"]
    end

    subgraph Ingestion["Dual Ingestion Adapters"]
        OAuthAdapter["Instagram OAuth & Graph Adapter\n(src/lib/instagram/)"]
        ZipHandler["ZIP Upload Validator\n(src/lib/extraction/)"]
        ZipExtractor["Safe Streaming Extractor\n(src/lib/extraction/)"]
        JsonParser["Zod JSON Parsers & Mojibake Fixer\n(src/lib/parsers/)"]
    end

    subgraph Core["Unified Processing & Persistence"]
        Normalizer["Data Normalization Engine\n(src/lib/normalization/)"]
        ActivityStore["Activity & Media Repository\n(src/lib/db/)"]
        AnalyticsEngine["Deterministic Analytics Engine\n(src/lib/analytics/)"]
        WrappedGen["Wrapped Report Builder\n(src/lib/wrapped/)"]
        DeletionSvc["User Data & Cascade Deletion\n(src/lib/privacy/)"]
    end

    DB[("PostgreSQL + Prisma")]
    MetaAPI["Meta Graph API\n(graph.instagram.com / graph.facebook.com)"]
    TempStorage["Transient Encrypted Scratch / Object Buffer\n(Auto-Purged Post-Extraction)"]

    Client --> API
    OAuthAPI --> OAuthAdapter --> MetaAPI
    ImportAPI --> ZipHandler --> TempStorage --> ZipExtractor --> JsonParser

    OAuthAdapter --> Normalizer
    JsonParser --> Normalizer
    Normalizer --> ActivityStore --> DB
    ActivityStore --> AnalyticsEngine --> WrappedGen --> DB
    WrappedAPI --> WrappedGen
    WrappedAPI --> DeletionSvc --> DB
    DeletionSvc --> TempStorage
```

---

## 2. Backend Module Responsibilities

| Module | Path | Responsibilities |
| :--- | :--- | :--- |
| **Authentication** | `src/lib/auth/` | Manages InstaWrapp user sessions (HTTP-only signed/encrypted session cookies), CSRF state nonces, and request authorization middleware. Keeps InstaWrapp identity separate from connected Instagram OAuth tokens. |
| **Instagram OAuth Integration** | `src/lib/instagram/` | Handles Meta OAuth state verification, authorization code → short-lived token → 60-day long-lived token exchange, AES-256-GCM server-side token encryption, proactive token refresh (when >24h old), Graph API pagination (`X-App-Usage` rate-limit backoff), and account disconnection/revocation. |
| **ZIP Upload Handling** | `src/lib/extraction/` | Validates MIME/magic bytes (`PK\x03\x04`), enforces max upload size, streams uploads into short-lived quarantine storage, creates an `ImportSession` + `ArchiveMetadata` record, and rejects malformed uploads early. |
| **File Extraction** | `src/lib/extraction/` | Inspects central directory headers before inflating, enforces compression-ratio and total uncompressed size limits (ZIP bomb defense), blocks path traversal (`../`) and symlinks, extracts **only allowlisted JSON paths** (skipping binaries and private DMs), and triggers immediate archive purge once parsed. |
| **JSON Parsing** | `src/lib/parsers/` | Detects sharded files (`posts_1.json`, `posts_2.json`), repairs Meta UTF-8/Latin-1 mojibake, parses JSON safely, and validates records with version-tolerant Zod schemas. Reports partial parse warnings without silently dropping data silently. |
| **Data Normalization** | `src/lib/normalization/` | Maps both `OAuth` payloads and `ParsedExportEnvelope` outputs into canonical `NormalizedActivity` and `NormalizedMediaRecord` records with deterministic `sourceRefHash` deduplication keys and strict provenance metadata. |
| **Activity Storage** | `src/lib/db/` | Prisma repositories performing idempotent batch upserts into PostgreSQL, maintaining `MonthlyActivitySummary` rollups, and tracking `ImportSession` lifecycle states (`PENDING` → `EXTRACTING` → `PARSING` → `COMPLETED` / `FAILED`). |
| **Analytics Processing** | `src/lib/analytics/` | Pure, side-effect-free computation layer reading normalized activities and media records for a `(userId, reportingYear)` and outputting `AnalyticsMetricEnvelope[]` with explicit availability and verification statuses. |
| **Wrapped Generation** | `src/lib/wrapped/` | Compiles verified `AnalyticsResult` records into ordered, card-ready `WrappedReport` JSON snapshots (including personality archetypes derived strictly from verified metrics, omitting cards whose metrics are `UNAVAILABLE`). |
| **User Data Deletion** | `src/lib/privacy/` | Provides atomic deletion of individual import sessions, disconnected Instagram accounts, or full user erasure across PostgreSQL tables, encrypted token vaults, and any transient upload buffers. |

---

## 3. Unified Ingestion Flow (OAuth & ZIP Convergence)

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant API as Backend API
    participant OA as OAuth Adapter
    participant ZA as ZIP Adapter
    participant N as Normalizer
    participant DB as PostgreSQL (Prisma)
    participant AN as Analytics Engine

    alt Method A: Official OAuth
        U->>API: POST /api/auth/instagram/start
        API-->>U: Meta OAuth Consent URL (with CSRF state)
        U->>API: GET /api/auth/instagram/callback?code=...
        API->>OA: Exchange & Encrypt Long-Lived Token
        OA->>DB: Save ConnectedAccount + Encrypted OAuthToken
        OA->>N: Fetch /me, /me/media, /insights -> Normalized Records
    else Method B: Data Export ZIP
        U->>API: POST /api/imports/zip/init
        U->>API: POST /api/imports/zip/{sessionId}/upload
        API->>ZA: Validate Magic Bytes + Safe Allowlisted JSON Extraction
        ZA->>N: Zod-Validated JSON Payloads -> Normalized Records
        ZA->>ZA: Purge Raw ZIP Archive Immediately
    end

    N->>DB: Upsert NormalizedActivity + NormalizedMediaRecord (deduped)
    DB->>AN: Run Deterministic Year Aggregation
    AN->>DB: Persist AnalyticsResult + WrappedReport Snapshot
    U->>API: GET /api/wrapped/{reportId}
```

---

## 4. Analytics Calculation Plan (Task 5)

Every calculation takes `(normalizedActivities, normalizedMediaRecords, grantedCapabilities, reportingYear)` and outputs an `AnalyticsMetricEnvelope`. **No calculation ever fabricates defaults or substitutes `0` when the underlying source is missing.**

### 4.1 Core Metrics Specification

| Metric Key | Input Source(s) | Exact Calculation Rule | Missing-Data / Availability Rule |
| :--- | :--- | :--- | :--- |
| `total_posts` | `MediaRecord` (`IMAGE`, `CAROUSEL_ALBUM`, `VIDEO`) & `POST_PUBLISHED` | Count distinct deduplicated posts in `reportingYear` | `AVAILABLE` if posts source present; `NOT_REQUESTED` if omitted from ZIP |
| `total_reels_published` | `MediaRecord` (`REEL`) & `REEL_PUBLISHED` | Count distinct Reels published in `reportingYear` | `AVAILABLE` if Reels present; `PARTIALLY_AVAILABLE` if API-only & older Reels truncated |
| `total_stories` | `STORY_PUBLISHED` (ZIP `stories.json`) or active API stories | Count archived stories in `reportingYear` | `AVAILABLE` via ZIP; `PARTIALLY_AVAILABLE` or `UNAVAILABLE` via OAuth-only (24h API window) |
| `total_likes_given` | `LIKE_GIVEN` (`liked_posts.json`, `liked_comments.json`) | Count outbound like events in `reportingYear` | `AVAILABLE` via ZIP; `UNAVAILABLE` via OAuth-only |
| `total_comments_made` | `COMMENT_MADE` (`post_comments_*.json`, `reels_comments.json`) | Count outbound comments authored in `reportingYear` | `AVAILABLE` via ZIP; `UNAVAILABLE` via OAuth-only |
| `total_likes_received` | `MediaRecord.likeCount` (OAuth) | Sum `likeCount` across `reportingYear` media | `AVAILABLE` via OAuth; `UNAVAILABLE` via ZIP-only |
| `total_views` | `MediaRecord.viewsCount` (OAuth Insights `views`) | Sum `viewsCount` across `reportingYear` media | `AVAILABLE` with `instagram_business_manage_insights`; `NOT_REQUESTED` if scope missing; `UNAVAILABLE` via ZIP-only |
| `total_reach` | Account/Media Insights (`reach`) | Prefer account-level deduplicated `reach` over reporting period if API supports period; fallback to per-media sum flagged `PARTIALLY_AVAILABLE` (non-deduplicated) | Strictly `OAUTH_INSIGHTS`; never estimated from likes |
| `monthly_activity` | `NormalizedActivity` timestamps | Group activity counts by `YYYY-MM` (`01`..`12`) broken down by `activityType` | `AVAILABLE` / `PARTIALLY_AVAILABLE` depending on which activity categories were supplied |
| `most_active_day` | `NormalizedActivity` timestamps | Day of week (`Monday`–`Sunday`) and peak calendar date (`YYYY-MM-DD`) with highest verified event count | Requires >= 1 verified timestamped event in `reportingYear`; otherwise `UNAVAILABLE` |
| `most_active_hour` | `NormalizedActivity` timestamps | Hour bucket (`00`–`23`, converted to user timezone if provided, else UTC explicitly labeled) with highest event count | Same as above; explicitly labels timezone basis |
| `top_performing_content` | `MediaRecord` (OAuth) | Top N media items ranked by `viewsCount` (primary) or `likeCount + commentCount` (secondary) | `AVAILABLE` via OAuth only; `UNAVAILABLE` via ZIP-only |
| `engagement_statistics` | `MediaRecord` (`likeCount`, `commentCount`, `savedCount`, `shareCount`, `reachCount`) | Avg likes/post, avg comments/post, engagement rate `(interactions / reach)` when `reach > 0` | Each sub-metric evaluated independently; omitted if denominator missing |
| `time_spent` | Separately authorized device/screen-time source (future) | Sum verified active duration minutes in `reportingYear` | **Strictly `UNAVAILABLE` / `REQUIRES_ADDITIONAL_DATA`** unless an explicit authorized screen-time source is connected |

### 4.2 Future Extensibility Hooks (Watch History & Reels Consumption)
The schema and normalizer reserve dedicated types (`VIDEO_WATCHED`, `metadata.durationSeconds`, `metadata.genreTag`, `metadata.targetUsername`) for future support of:
- **`reels_watched`:** Count of `VIDEO_WATCHED` events if verified in future Meta export formats or authorized telemetry.
- **`reel_genres`:** Derived topic distribution only when reliable category/topic metadata is present (`EXPERIMENTAL_UNVERIFIED` until schema consistency is proven).
- **`most_watched_creators`:** Top `targetUsername` aggregation over verified `VIDEO_WATCHED` records.
- **`viewing_duration`:** Sum of `metadata.durationSeconds` only when explicit duration values are supplied (never multiplied by heuristic constants).
