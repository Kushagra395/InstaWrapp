# InstaWrapp — Database Schema Design (PostgreSQL + Prisma)

This schema supports multiple imports per user, multiple data sources (`OAUTH_INSTAGRAM`, `OAUTH_FACEBOOK`, `ZIP_ARCHIVE`), multi-year reporting, deterministic deduplication, provenance tracking, account disconnection, and full cascading user data deletion.

> **Security Invariants:**
> - **Never** stores raw Instagram passwords.
> - **Never** returns or serializes `OAuthToken` rows to frontend clients.
> - **Never** stores private Direct Message contents (`messages/inbox`).

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ ConnectedInstagramAccount : owns
    User ||--o{ DataImportSession : initiates
    User ||--o{ NormalizedActivity : owns
    User ||--o{ MediaRecord : owns
    User ||--o{ MonthlyActivitySummary : aggregates
    User ||--o{ AnalyticsResult : computes
    User ||--o{ WrappedReport : generates

    ConnectedInstagramAccount ||--o| OAuthToken : secures
    ConnectedInstagramAccount ||--o{ DataImportSession : sources

    DataImportSession ||--o| UploadedArchiveMetadata : describes
    DataImportSession ||--o{ NormalizedActivity : produces
    DataImportSession ||--o{ MediaRecord : produces

    MediaRecord ||--o{ NormalizedActivity : references
    WrappedReport ||--o{ AnalyticsResult : contains
```

---

## 2. Conceptual Prisma Schema

```prisma
// Conceptual schema for Chunk 3 architecture review (not yet deployed).

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum AuthProvider {
  EMAIL
  INSTAGRAM_OAUTH
}

enum AccountType {
  PERSONAL
  CREATOR
  BUSINESS
  UNKNOWN
}

enum IngestionSource {
  OAUTH_INSTAGRAM
  OAUTH_FACEBOOK
  ZIP_ARCHIVE
}

enum ImportStatus {
  PENDING
  UPLOADING
  VALIDATING
  EXTRACTING
  PARSING
  NORMALIZING
  COMPLETED
  PARTIAL_SUCCESS
  FAILED
  DELETED
}

enum ActivityType {
  POST_PUBLISHED
  REEL_PUBLISHED
  STORY_PUBLISHED
  LIKE_GIVEN
  COMMENT_LIKED
  COMMENT_MADE
  VIDEO_WATCHED
  FOLLOW_CREATED
}

enum MediaType {
  IMAGE
  VIDEO
  CAROUSEL_ALBUM
  REEL
  STORY
}

enum MetricAvailability {
  AVAILABLE
  PARTIALLY_AVAILABLE
  UNAVAILABLE
  NOT_REQUESTED
  REQUIRES_ADDITIONAL_DATA
}

enum MetricVerification {
  OFFICIAL_API
  OFFICIAL_USER_EXPORT
  DERIVED_COMPUTED
  EXPERIMENTAL_UNVERIFIED
}

enum WrappedReportStatus {
  GENERATING
  READY
  FAILED
  ARCHIVED
}

// 1. Users
model User {
  id                String                      @id @default(cuid())
  email             String?                     @unique
  displayName       String?
  timezone          String                      @default("UTC")
  createdAt         DateTime                    @default(now())
  updatedAt         DateTime                    @updatedAt

  accounts          ConnectedInstagramAccount[]
  importSessions    DataImportSession[]
  activities        NormalizedActivity[]
  mediaRecords      MediaRecord[]
  monthlySummaries  MonthlyActivitySummary[]
  analyticsResults  AnalyticsResult[]
  wrappedReports    WrappedReport[]
}

// 2. Connected Instagram Accounts
model ConnectedInstagramAccount {
  id                String              @id @default(cuid())
  userId            String
  igUserId          String              // Instagram App-Scoped User ID
  username          String
  accountType       AccountType         @default(UNKNOWN)
  loginMethod       IngestionSource     // OAUTH_INSTAGRAM or OAUTH_FACEBOOK
  isActive          Boolean             @default(true)
  disconnectedAt    DateTime?
  lastSyncedAt      DateTime?
  createdAt         DateTime            @default(now())
  updatedAt         DateTime            @updatedAt

  user              User                @relation(fields: [userId], references: [id], onDelete: Cascade)
  oauthToken        OAuthToken?
  importSessions    DataImportSession[]

  @@unique([userId, igUserId])
  @@index([userId, isActive])
}

// 3. OAuth Tokens & Permissions (Strictly Server-Only)
model OAuthToken {
  id                  String                     @id @default(cuid())
  accountId           String                     @unique
  encryptedAccessToken String                    // AES-256-GCM ciphertext
  encryptionIv        String                     // Unique 96-bit IV (hex/base64)
  encryptionAuthTag   String                     // GCM authentication tag
  keyVersion          Int                        @default(1)
  tokenType           String                     @default("long_lived")
  grantedScopes       String[]                   // e.g. ["instagram_business_basic", "instagram_business_manage_insights"]
  expiresAt           DateTime
  lastRefreshedAt     DateTime?
  revokedAt           DateTime?
  createdAt           DateTime                   @default(now())
  updatedAt           DateTime                   @updatedAt

  account             ConnectedInstagramAccount  @relation(fields: [accountId], references: [id], onDelete: Cascade)

  @@index([expiresAt])
}

// 4. Data Import Sessions
model DataImportSession {
  id                String                      @id @default(cuid())
  userId            String
  accountId         String?
  source            IngestionSource
  reportingYear     Int?                        // Optional target year filter; null = all detected years
  status            ImportStatus                @default(PENDING)
  progressPercent   Int                         @default(0)
  detectedFiles     String[]                    @default([])
  warnings          Json?                       // Non-fatal schema/partial-coverage notes
  errorCode         String?
  errorMessage      String?
  startedAt         DateTime                    @default(now())
  completedAt       DateTime?
  createdAt         DateTime                    @default(now())
  updatedAt         DateTime                    @updatedAt

  user              User                        @relation(fields: [userId], references: [id], onDelete: Cascade)
  account           ConnectedInstagramAccount?  @relation(fields: [accountId], references: [id], onDelete: SetNull)
  archiveMetadata   UploadedArchiveMetadata?
  activities        NormalizedActivity[]
  mediaRecords      MediaRecord[]

  @@index([userId, createdAt])
  @@index([userId, status])
}

// 5. Uploaded Archive Metadata (Raw ZIP is purged post-extraction)
model UploadedArchiveMetadata {
  id                  String             @id @default(cuid())
  importSessionId     String             @unique
  originalFileName    String
  fileSizeBytes       BigInt
  sha256Checksum      String             // Detects identical re-uploads
  uncompressedBytes   BigInt?
  entryCount          Int?
  exportedAt          DateTime?          // Parsed from archive metadata if present
  purgedAt            DateTime?          // Timestamp when raw archive buffer was deleted
  createdAt           DateTime           @default(now())

  importSession       DataImportSession  @relation(fields: [importSessionId], references: [id], onDelete: Cascade)

  @@index([sha256Checksum])
}

// 6. Extracted & Normalized Activities
model NormalizedActivity {
  id                   String             @id @default(cuid())
  userId               String
  importSessionId      String
  mediaRecordId        String?
  source               IngestionSource
  activityType         ActivityType
  occurredAt           DateTime
  reportingYear        Int
  sourceRefHash        String             // Deterministic SHA-256 deduplication key
  sourceFileOrEndpoint String             // Provenance: e.g. "liked_posts.json" or "GET /me/media"
  metadata             Json?              // Sanitized typed metadata (no DM bodies, no PII secrets)
  createdAt            DateTime           @default(now())

  user                 User               @relation(fields: [userId], references: [id], onDelete: Cascade)
  importSession        DataImportSession  @relation(fields: [importSessionId], references: [id], onDelete: Cascade)
  mediaRecord          MediaRecord?       @relation(fields: [mediaRecordId], references: [id], onDelete: SetNull)

  @@unique([userId, sourceRefHash])
  @@index([userId, reportingYear, activityType])
  @@index([userId, occurredAt])
}

// 7. Media Records
model MediaRecord {
  id                String                @id @default(cuid())
  userId            String
  importSessionId   String
  source            IngestionSource
  externalMediaId   String?               // Graph API media ID
  archiveAssetRef   String?               // Relative path inside archive (metadata only)
  dedupKey          String                // Deterministic unique key per user
  mediaType         MediaType
  publishedAt       DateTime
  reportingYear     Int
  likeCount         Int?
  commentCount      Int?
  viewsCount        Int?                  // Replaces deprecated impressions/plays
  reachCount        Int?
  savedCount        Int?
  shareCount        Int?
  permalink         String?
  lastSyncedAt      DateTime              @default(now())
  createdAt         DateTime              @default(now())
  updatedAt         DateTime              @updatedAt

  user              User                  @relation(fields: [userId], references: [id], onDelete: Cascade)
  importSession     DataImportSession     @relation(fields: [importSessionId], references: [id], onDelete: Cascade)
  activities        NormalizedActivity[]

  @@unique([userId, dedupKey])
  @@index([userId, reportingYear, mediaType])
}

// 8. Monthly Activity Summaries
model MonthlyActivitySummary {
  id                String         @id @default(cuid())
  userId            String
  reportingYear     Int
  month             Int            // 1..12
  activityType      ActivityType
  source            IngestionSource
  eventCount        Int
  updatedAt         DateTime       @updatedAt

  user              User           @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, reportingYear, month, activityType, source])
  @@index([userId, reportingYear])
}

// 9. Analytics Results (Provenance-Aware Metrics)
model AnalyticsResult {
  id                String              @id @default(cuid())
  userId            String
  wrappedReportId   String?
  reportingYear     Int
  metricKey         String              // e.g. "total_likes_given", "total_reach"
  valueJson         Json?               // Structured value; null when UNAVAILABLE
  unit              String?
  availability      MetricAvailability
  verification      MetricVerification
  sourceLabel       String              // e.g. "ZIP_EXPORT", "OAUTH_INSIGHTS"
  coverageNote      String?
  computedAt        DateTime            @default(now())
  updatedAt         DateTime            @updatedAt

  user              User                @relation(fields: [userId], references: [id], onDelete: Cascade)
  wrappedReport     WrappedReport?      @relation(fields: [wrappedReportId], references: [id], onDelete: SetNull)

  @@unique([userId, reportingYear, metricKey])
  @@index([wrappedReportId])
}

// 10. Wrapped Reports
model WrappedReport {
  id                String               @id @default(cuid())
  userId            String
  reportingYear     Int
  title             String
  status            WrappedReportStatus  @default(GENERATING)
  sourcesUsed       IngestionSource[]
  cardsPayload      Json                 // Ordered presentation snapshot containing only available cards
  shareSlug         String?              @unique
  isPublic          Boolean              @default(false)
  generatedAt       DateTime             @default(now())
  updatedAt         DateTime             @updatedAt

  user              User                 @relation(fields: [userId], references: [id], onDelete: Cascade)
  analyticsResults  AnalyticsResult[]

  @@unique([userId, reportingYear])
  @@index([shareSlug])
}
```

---

## 3. Key Schema Design Decisions

1. **Multi-Import & Multi-Source Support:** `DataImportSession` tracks each OAuth sync or ZIP upload independently, recording `detectedFiles`, `warnings`, and `errorCode`. Users can import multiple years or combine OAuth + ZIP in the same year.
2. **Idempotent Duplicate Prevention:** `NormalizedActivity` enforces `@@unique([userId, sourceRefHash])`, and `MediaRecord` enforces `@@unique([userId, dedupKey])`. Re-uploading an overlapping ZIP archive skips/updates duplicates cleanly without inflating counts.
3. **Account Disconnection vs. Historical Reports:** Disconnecting an Instagram account marks `ConnectedInstagramAccount.isActive = false`, sets `disconnectedAt`, and deletes/revokes the associated `OAuthToken` row immediately, while optionally letting the user choose whether to retain or purge imported analytics.
4. **Full User Deletion (`Cascade`):** Every table carries `onDelete: Cascade` back to `User` (and `DataImportSession` cascades to its extracted `NormalizedActivity` / `MediaRecord` rows) so both selective import deletion and full account deletion are atomic and deterministic.
