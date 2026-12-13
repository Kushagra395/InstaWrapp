-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('PERSONAL', 'CREATOR', 'BUSINESS', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "IngestionSource" AS ENUM ('OAUTH_INSTAGRAM', 'OAUTH_FACEBOOK', 'ZIP_ARCHIVE');

-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('PENDING', 'UPLOADING', 'VALIDATING', 'EXTRACTING', 'PARSING', 'NORMALIZING', 'COMPLETED', 'PARTIAL_SUCCESS', 'FAILED', 'DELETED');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('POST_PUBLISHED', 'REEL_PUBLISHED', 'STORY_PUBLISHED', 'LIKE_GIVEN', 'COMMENT_LIKED', 'COMMENT_MADE', 'VIDEO_WATCHED', 'FOLLOW_CREATED');

-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('IMAGE', 'VIDEO', 'CAROUSEL_ALBUM', 'REEL', 'STORY');

-- CreateEnum
CREATE TYPE "MetricAvailability" AS ENUM ('AVAILABLE', 'PARTIALLY_AVAILABLE', 'UNAVAILABLE', 'NOT_REQUESTED', 'REQUIRES_ADDITIONAL_DATA');

-- CreateEnum
CREATE TYPE "MetricVerification" AS ENUM ('OFFICIAL_API', 'OFFICIAL_USER_EXPORT', 'DERIVED_COMPUTED', 'EXPERIMENTAL_UNVERIFIED');

-- CreateEnum
CREATE TYPE "WrappedReportStatus" AS ENUM ('GENERATING', 'READY', 'FAILED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT,
    "emailVerifiedAt" TIMESTAMP(3),
    "displayName" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuthSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MagicLinkToken" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "userId" TEXT,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MagicLinkToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConnectedInstagramAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "igUserId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "accountType" "AccountType" NOT NULL DEFAULT 'UNKNOWN',
    "loginMethod" "IngestionSource" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "disconnectedAt" TIMESTAMP(3),
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConnectedInstagramAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OAuthToken" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "encryptedAccessToken" TEXT NOT NULL,
    "encryptionIv" TEXT NOT NULL,
    "encryptionAuthTag" TEXT NOT NULL,
    "keyVersion" INTEGER NOT NULL DEFAULT 1,
    "tokenType" TEXT NOT NULL DEFAULT 'long_lived',
    "grantedScopes" TEXT[],
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "lastRefreshedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OAuthToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataImportSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT,
    "source" "IngestionSource" NOT NULL,
    "reportingYear" INTEGER,
    "status" "ImportStatus" NOT NULL DEFAULT 'PENDING',
    "progressPercent" INTEGER NOT NULL DEFAULT 0,
    "detectedFiles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "warnings" JSONB,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DataImportSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UploadedArchiveMetadata" (
    "id" TEXT NOT NULL,
    "importSessionId" TEXT NOT NULL,
    "originalFileName" TEXT NOT NULL,
    "fileSizeBytes" BIGINT NOT NULL,
    "sha256Checksum" TEXT NOT NULL,
    "uncompressedBytes" BIGINT,
    "entryCount" INTEGER,
    "exportedAt" TIMESTAMP(3),
    "purgedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UploadedArchiveMetadata_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NormalizedActivity" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "importSessionId" TEXT NOT NULL,
    "mediaRecordId" TEXT,
    "source" "IngestionSource" NOT NULL,
    "activityType" "ActivityType" NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "reportingYear" INTEGER NOT NULL,
    "sourceRefHash" TEXT NOT NULL,
    "sourceFileOrEndpoint" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NormalizedActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "importSessionId" TEXT NOT NULL,
    "source" "IngestionSource" NOT NULL,
    "externalMediaId" TEXT,
    "archiveAssetRef" TEXT,
    "dedupKey" TEXT NOT NULL,
    "mediaType" "MediaType" NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "reportingYear" INTEGER NOT NULL,
    "likeCount" INTEGER,
    "commentCount" INTEGER,
    "viewsCount" INTEGER,
    "reachCount" INTEGER,
    "savedCount" INTEGER,
    "shareCount" INTEGER,
    "permalink" TEXT,
    "lastSyncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MediaRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyActivitySummary" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reportingYear" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "activityType" "ActivityType" NOT NULL,
    "source" "IngestionSource" NOT NULL,
    "eventCount" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyActivitySummary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnalyticsResult" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "wrappedReportId" TEXT,
    "reportingYear" INTEGER NOT NULL,
    "metricKey" TEXT NOT NULL,
    "valueJson" JSONB,
    "unit" TEXT,
    "availability" "MetricAvailability" NOT NULL,
    "verification" "MetricVerification" NOT NULL,
    "sourceLabel" TEXT NOT NULL,
    "coverageNote" TEXT,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AnalyticsResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WrappedReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reportingYear" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "status" "WrappedReportStatus" NOT NULL DEFAULT 'GENERATING',
    "sourcesUsed" "IngestionSource"[],
    "cardsPayload" JSONB NOT NULL,
    "shareSlug" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WrappedReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "AuthSession_tokenHash_key" ON "AuthSession"("tokenHash");

-- CreateIndex
CREATE INDEX "AuthSession_userId_expiresAt_idx" ON "AuthSession"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX "AuthSession_expiresAt_idx" ON "AuthSession"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "MagicLinkToken_tokenHash_key" ON "MagicLinkToken"("tokenHash");

-- CreateIndex
CREATE INDEX "MagicLinkToken_email_expiresAt_idx" ON "MagicLinkToken"("email", "expiresAt");

-- CreateIndex
CREATE INDEX "MagicLinkToken_expiresAt_idx" ON "MagicLinkToken"("expiresAt");

-- CreateIndex
CREATE INDEX "ConnectedInstagramAccount_userId_isActive_idx" ON "ConnectedInstagramAccount"("userId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ConnectedInstagramAccount_userId_igUserId_key" ON "ConnectedInstagramAccount"("userId", "igUserId");

-- CreateIndex
CREATE UNIQUE INDEX "OAuthToken_accountId_key" ON "OAuthToken"("accountId");

-- CreateIndex
CREATE INDEX "OAuthToken_expiresAt_idx" ON "OAuthToken"("expiresAt");

-- CreateIndex
CREATE INDEX "DataImportSession_userId_createdAt_idx" ON "DataImportSession"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "DataImportSession_userId_status_idx" ON "DataImportSession"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "UploadedArchiveMetadata_importSessionId_key" ON "UploadedArchiveMetadata"("importSessionId");

-- CreateIndex
CREATE INDEX "UploadedArchiveMetadata_sha256Checksum_idx" ON "UploadedArchiveMetadata"("sha256Checksum");

-- CreateIndex
CREATE INDEX "NormalizedActivity_userId_reportingYear_activityType_idx" ON "NormalizedActivity"("userId", "reportingYear", "activityType");

-- CreateIndex
CREATE INDEX "NormalizedActivity_userId_occurredAt_idx" ON "NormalizedActivity"("userId", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "NormalizedActivity_userId_sourceRefHash_key" ON "NormalizedActivity"("userId", "sourceRefHash");

-- CreateIndex
CREATE INDEX "MediaRecord_userId_reportingYear_mediaType_idx" ON "MediaRecord"("userId", "reportingYear", "mediaType");

-- CreateIndex
CREATE UNIQUE INDEX "MediaRecord_userId_dedupKey_key" ON "MediaRecord"("userId", "dedupKey");

-- CreateIndex
CREATE INDEX "MonthlyActivitySummary_userId_reportingYear_idx" ON "MonthlyActivitySummary"("userId", "reportingYear");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyActivitySummary_userId_reportingYear_month_activityT_key" ON "MonthlyActivitySummary"("userId", "reportingYear", "month", "activityType", "source");

-- CreateIndex
CREATE INDEX "AnalyticsResult_wrappedReportId_idx" ON "AnalyticsResult"("wrappedReportId");

-- CreateIndex
CREATE UNIQUE INDEX "AnalyticsResult_userId_reportingYear_metricKey_key" ON "AnalyticsResult"("userId", "reportingYear", "metricKey");

-- CreateIndex
CREATE UNIQUE INDEX "WrappedReport_shareSlug_key" ON "WrappedReport"("shareSlug");

-- CreateIndex
CREATE UNIQUE INDEX "WrappedReport_userId_reportingYear_key" ON "WrappedReport"("userId", "reportingYear");

-- AddForeignKey
ALTER TABLE "AuthSession" ADD CONSTRAINT "AuthSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MagicLinkToken" ADD CONSTRAINT "MagicLinkToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectedInstagramAccount" ADD CONSTRAINT "ConnectedInstagramAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OAuthToken" ADD CONSTRAINT "OAuthToken_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "ConnectedInstagramAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataImportSession" ADD CONSTRAINT "DataImportSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataImportSession" ADD CONSTRAINT "DataImportSession_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "ConnectedInstagramAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UploadedArchiveMetadata" ADD CONSTRAINT "UploadedArchiveMetadata_importSessionId_fkey" FOREIGN KEY ("importSessionId") REFERENCES "DataImportSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NormalizedActivity" ADD CONSTRAINT "NormalizedActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NormalizedActivity" ADD CONSTRAINT "NormalizedActivity_importSessionId_fkey" FOREIGN KEY ("importSessionId") REFERENCES "DataImportSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NormalizedActivity" ADD CONSTRAINT "NormalizedActivity_mediaRecordId_fkey" FOREIGN KEY ("mediaRecordId") REFERENCES "MediaRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaRecord" ADD CONSTRAINT "MediaRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaRecord" ADD CONSTRAINT "MediaRecord_importSessionId_fkey" FOREIGN KEY ("importSessionId") REFERENCES "DataImportSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyActivitySummary" ADD CONSTRAINT "MonthlyActivitySummary_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnalyticsResult" ADD CONSTRAINT "AnalyticsResult_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnalyticsResult" ADD CONSTRAINT "AnalyticsResult_wrappedReportId_fkey" FOREIGN KEY ("wrappedReportId") REFERENCES "WrappedReport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WrappedReport" ADD CONSTRAINT "WrappedReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
