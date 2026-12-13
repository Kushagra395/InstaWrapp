import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import dotenv from "dotenv";
import {
  ResendMagicLinkMailer,
  requestMagicLink,
  revokeSessionToken,
  validateSessionToken,
  verifyMagicLink,
  type MagicLinkMailer,
  type SendMagicLinkParams,
} from "@/lib/auth";
import { encryptToken } from "@/lib/crypto";
import { checkDatabaseHealth, disconnectDatabase, prisma } from "@/lib/db";
import {
  deleteImportedAndConnectedData,
  deleteUserAccountAndAllData,
} from "@/lib/privacy";
import { AppError } from "@/lib/utils";

const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}

const TEST_AUTH_SECRET = crypto.randomBytes(32).toString("hex");
const createdUserIds = new Set<string>();
const createdEmails = new Set<string>();

function makeTestEmail(tag: string): string {
  const email = `chunk4-test+${tag}-${crypto.randomUUID()}@instawrapp.local`;
  createdEmails.add(email);
  return email;
}

describe("Neon PostgreSQL, Auth, Constraints & Deletion Integration", () => {
  after(async () => {
    for (const userId of createdUserIds) {
      await deleteUserAccountAndAllData(userId).catch(() => undefined);
    }
    for (const email of createdEmails) {
      await prisma.magicLinkToken
        .deleteMany({ where: { email } })
        .catch(() => undefined);
      await prisma.user
        .deleteMany({ where: { email } })
        .catch(() => undefined);
    }
    await disconnectDatabase();
  });

  it("1. verifies live Neon database connectivity via checkDatabaseHealth()", async () => {
    const health = await checkDatabaseHealth();
    assert.equal(health.status, "connected");
    assert.equal(typeof health.latencyMs, "number");
  });

  it("2. verifies initial Prisma migration and all 12 expected tables exist", async () => {
    const migrations = await prisma.$queryRaw<
      Array<{ migration_name: string; finished_at: Date | null }>
    >`SELECT migration_name, finished_at FROM "_prisma_migrations"`;
    assert.ok(migrations.length >= 1);
    assert.ok(migrations.some((m) => m.finished_at !== null));

    const tables = await prisma.$queryRaw<Array<{ table_name: string }>>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    `;
    const tableNames = new Set(tables.map((t) => t.table_name));
    for (const expected of [
      "User",
      "AuthSession",
      "MagicLinkToken",
      "ConnectedInstagramAccount",
      "OAuthToken",
      "DataImportSession",
      "UploadedArchiveMetadata",
      "NormalizedActivity",
      "MediaRecord",
      "MonthlyActivitySummary",
      "AnalyticsResult",
      "WrappedReport",
    ]) {
      assert.ok(tableNames.has(expected), `Missing expected table: ${expected}`);
    }
  });

  it("3. fails explicitly when email provider is unconfigured (never fakes delivery)", async () => {
    const originalKey = process.env.RESEND_API_KEY;
    const originalFrom = process.env.EMAIL_FROM;
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;

    try {
      const email = makeTestEmail("no-mailer");
      await assert.rejects(
        () =>
          requestMagicLink({
            email,
            mailer: new ResendMagicLinkMailer(),
            authSecret: TEST_AUTH_SECRET,
          }),
        (err: unknown) =>
          err instanceof AppError &&
          err.code === "EMAIL_PROVIDER_NOT_CONFIGURED",
      );

      // Verify orphaned token was cleaned up when email send failed
      const remaining = await prisma.magicLinkToken.count({ where: { email } });
      assert.equal(remaining, 0);
    } finally {
      if (originalKey !== undefined) process.env.RESEND_API_KEY = originalKey;
      if (originalFrom !== undefined) process.env.EMAIL_FROM = originalFrom;
    }
  });

  it("4. handles magic-link registration, single-use verification, session validation, expiration & logout", async () => {
    const email = makeTestEmail("auth-flow");
    const delivered: SendMagicLinkParams[] = [];

    const stubMailer: MagicLinkMailer = {
      async sendMagicLink(params) {
        delivered.push(params);
      },
    };

    await requestMagicLink({
      email,
      appBaseUrl: "http://localhost:3000",
      mailer: stubMailer,
      authSecret: TEST_AUTH_SECRET,
    });

    assert.equal(delivered.length, 1);
    const sentUrl = new URL(delivered[0]!.magicLinkUrl);
    const rawMagicToken = sentUrl.searchParams.get("token");
    assert.ok(rawMagicToken && rawMagicToken.length > 20);

    // Verify registers new user & creates session
    const verified = await verifyMagicLink({
      rawToken: rawMagicToken,
      userAgent: "node-test-runner",
      authSecret: TEST_AUTH_SECRET,
    });
    createdUserIds.add(verified.session.user.id);

    assert.equal(verified.session.user.email, email);
    assert.ok(verified.session.user.emailVerifiedAt instanceof Date);

    // Replay of the same magic-link token must fail
    await assert.rejects(
      () =>
        verifyMagicLink({
          rawToken: rawMagicToken,
          authSecret: TEST_AUTH_SECRET,
        }),
      (err: unknown) =>
        err instanceof AppError &&
        err.code === "INVALID_OR_EXPIRED_MAGIC_LINK",
    );

    // Valid session authorizes user
    const active = await validateSessionToken(
      verified.rawSessionToken,
      TEST_AUTH_SECRET,
    );
    assert.ok(active);
    assert.equal(active.user.id, verified.session.user.id);

    // Unknown session token is rejected
    assert.equal(
      await validateSessionToken("nonexistent-token", TEST_AUTH_SECRET),
      null,
    );

    // Logout revokes session
    const revoked = await revokeSessionToken(
      verified.rawSessionToken,
      TEST_AUTH_SECRET,
    );
    assert.equal(revoked, true);
    assert.equal(
      await validateSessionToken(verified.rawSessionToken, TEST_AUTH_SECRET),
      null,
    );

    // Expired session is rejected even if not revoked
    await requestMagicLink({
      email,
      appBaseUrl: "http://localhost:3000",
      mailer: stubMailer,
      authSecret: TEST_AUTH_SECRET,
    });
    const secondToken = new URL(delivered[1]!.magicLinkUrl).searchParams.get(
      "token",
    )!;
    const expiredVerified = await verifyMagicLink({
      rawToken: secondToken,
      authSecret: TEST_AUTH_SECRET,
      sessionTtlMs: -1000,
    });
    assert.equal(
      await validateSessionToken(
        expiredVerified.rawSessionToken,
        TEST_AUTH_SECRET,
      ),
      null,
    );
  });

  it("5. enforces unique database constraints and supports selective + full atomic data deletion", async () => {
    const email = makeTestEmail("constraints-deletion");
    const user = await prisma.user.create({
      data: {
        email,
        emailVerifiedAt: new Date(),
      },
    });
    createdUserIds.add(user.id);

    // Duplicate user email constraint
    await assert.rejects(() => prisma.user.create({ data: { email } }));

    const account = await prisma.connectedInstagramAccount.create({
      data: {
        userId: user.id,
        igUserId: "ig_test_1001",
        username: "test_creator",
        accountType: "CREATOR",
        loginMethod: "OAUTH_INSTAGRAM",
      },
    });

    const encrypted = encryptToken("sample-secret-value", {
      activeVersion: 1,
      keys: new Map([[1, crypto.randomBytes(32)]]),
    });
    await prisma.oAuthToken.create({
      data: {
        accountId: account.id,
        ...encrypted,
        grantedScopes: ["instagram_business_basic"],
        expiresAt: new Date(Date.now() + 3_600_000),
      },
    });

    const sessionRecord = await prisma.dataImportSession.create({
      data: {
        userId: user.id,
        accountId: account.id,
        source: "ZIP_ARCHIVE",
        reportingYear: 2026,
        status: "COMPLETED",
      },
    });

    await prisma.uploadedArchiveMetadata.create({
      data: {
        importSessionId: sessionRecord.id,
        originalFileName: "export.zip",
        fileSizeBytes: BigInt(1024),
        sha256Checksum: "abc123",
      },
    });

    const media = await prisma.mediaRecord.create({
      data: {
        userId: user.id,
        importSessionId: sessionRecord.id,
        source: "ZIP_ARCHIVE",
        dedupKey: "media-dedup-1",
        mediaType: "REEL",
        publishedAt: new Date("2026-06-01T12:00:00Z"),
        reportingYear: 2026,
      },
    });

    // Duplicate MediaRecord dedupKey constraint
    await assert.rejects(() =>
      prisma.mediaRecord.create({
        data: {
          userId: user.id,
          importSessionId: sessionRecord.id,
          source: "ZIP_ARCHIVE",
          dedupKey: "media-dedup-1",
          mediaType: "REEL",
          publishedAt: new Date("2026-06-01T12:00:00Z"),
          reportingYear: 2026,
        },
      }),
    );

    await prisma.normalizedActivity.create({
      data: {
        userId: user.id,
        importSessionId: sessionRecord.id,
        mediaRecordId: media.id,
        source: "ZIP_ARCHIVE",
        activityType: "REEL_PUBLISHED",
        occurredAt: new Date("2026-06-01T12:00:00Z"),
        reportingYear: 2026,
        sourceRefHash: "activity-hash-1",
        sourceFileOrEndpoint: "reels.json",
      },
    });

    // Duplicate NormalizedActivity sourceRefHash constraint
    await assert.rejects(() =>
      prisma.normalizedActivity.create({
        data: {
          userId: user.id,
          importSessionId: sessionRecord.id,
          source: "ZIP_ARCHIVE",
          activityType: "REEL_PUBLISHED",
          occurredAt: new Date("2026-06-01T12:00:00Z"),
          reportingYear: 2026,
          sourceRefHash: "activity-hash-1",
          sourceFileOrEndpoint: "reels.json",
        },
      }),
    );

    await prisma.monthlyActivitySummary.create({
      data: {
        userId: user.id,
        reportingYear: 2026,
        month: 6,
        activityType: "REEL_PUBLISHED",
        source: "ZIP_ARCHIVE",
        eventCount: 1,
      },
    });

    const report = await prisma.wrappedReport.create({
      data: {
        userId: user.id,
        reportingYear: 2026,
        title: "2026 Wrapped",
        status: "READY",
        sourcesUsed: ["ZIP_ARCHIVE"],
        cardsPayload: [],
      },
    });

    await prisma.analyticsResult.create({
      data: {
        userId: user.id,
        wrappedReportId: report.id,
        reportingYear: 2026,
        metricKey: "total_reels_published",
        valueJson: 1,
        unit: "reels",
        availability: "AVAILABLE",
        verification: "OFFICIAL_USER_EXPORT",
        sourceLabel: "ZIP_EXPORT",
      },
    });

    // Selective deletion removes imported & connected data while keeping User
    const selectiveSummary = await deleteImportedAndConnectedData(user.id);
    assert.equal(selectiveSummary.oauthTokens, 1);
    assert.equal(selectiveSummary.connectedAccounts, 1);
    assert.equal(selectiveSummary.activities, 1);
    assert.equal(selectiveSummary.mediaRecords, 1);
    assert.equal(selectiveSummary.monthlySummaries, 1);
    assert.equal(selectiveSummary.analyticsResults, 1);
    assert.equal(selectiveSummary.wrappedReports, 1);
    assert.equal(selectiveSummary.archiveMetadata, 1);
    assert.equal(selectiveSummary.importSessions, 1);
    assert.equal(selectiveSummary.users, 0);

    const stillExists = await prisma.user.findUnique({ where: { id: user.id } });
    assert.ok(stillExists);

    // Full deletion removes User and remaining auth records
    const fullSummary = await deleteUserAccountAndAllData(user.id);
    assert.equal(fullSummary.users, 1);
    createdUserIds.delete(user.id);

    const gone = await prisma.user.findUnique({ where: { id: user.id } });
    assert.equal(gone, null);
  });
});
