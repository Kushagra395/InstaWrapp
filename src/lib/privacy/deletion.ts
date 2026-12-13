import "server-only";
import { assertServerOnly } from "@/config";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

export interface DeletedDataSummary {
  readonly oauthTokens: number;
  readonly connectedAccounts: number;
  readonly activities: number;
  readonly mediaRecords: number;
  readonly monthlySummaries: number;
  readonly analyticsResults: number;
  readonly wrappedReports: number;
  readonly archiveMetadata: number;
  readonly importSessions: number;
  readonly magicLinkTokens: number;
  readonly authSessions: number;
  readonly users: number;
}

async function purgeInstagramDataTx(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<Omit<DeletedDataSummary, "magicLinkTokens" | "authSessions" | "users">> {
  const accounts = await tx.connectedInstagramAccount.findMany({
    where: { userId },
    select: { id: true },
  });
  const accountIds = accounts.map((a) => a.id);

  const importSessions = await tx.dataImportSession.findMany({
    where: { userId },
    select: { id: true },
  });
  const importSessionIds = importSessions.map((s) => s.id);

  const oauthTokens =
    accountIds.length > 0
      ? await tx.oAuthToken.deleteMany({
          where: { accountId: { in: accountIds } },
        })
      : { count: 0 };

  const activities = await tx.normalizedActivity.deleteMany({
    where: { userId },
  });
  const mediaRecords = await tx.mediaRecord.deleteMany({
    where: { userId },
  });
  const monthlySummaries = await tx.monthlyActivitySummary.deleteMany({
    where: { userId },
  });
  const analyticsResults = await tx.analyticsResult.deleteMany({
    where: { userId },
  });
  const wrappedReports = await tx.wrappedReport.deleteMany({
    where: { userId },
  });
  const archiveMetadata =
    importSessionIds.length > 0
      ? await tx.uploadedArchiveMetadata.deleteMany({
          where: { importSessionId: { in: importSessionIds } },
        })
      : { count: 0 };
  const deletedImportSessions = await tx.dataImportSession.deleteMany({
    where: { userId },
  });
  const connectedAccounts = await tx.connectedInstagramAccount.deleteMany({
    where: { userId },
  });

  return {
    oauthTokens: oauthTokens.count,
    connectedAccounts: connectedAccounts.count,
    activities: activities.count,
    mediaRecords: mediaRecords.count,
    monthlySummaries: monthlySummaries.count,
    analyticsResults: analyticsResults.count,
    wrappedReports: wrappedReports.count,
    archiveMetadata: archiveMetadata.count,
    importSessions: deletedImportSessions.count,
  };
}

/**
 * Deletes all imported Instagram data, connected Instagram accounts, OAuth tokens,
 * analytics, and Wrapped reports for a user inside one atomic transaction while
 * keeping their InstaWrapp user account and active login session intact.
 */
export async function deleteImportedAndConnectedData(
  userId: string,
): Promise<DeletedDataSummary> {
  assertServerOnly("deleteImportedAndConnectedData()");

  return prisma.$transaction(async (tx) => {
    const purged = await purgeInstagramDataTx(tx, userId);
    return {
      ...purged,
      magicLinkTokens: 0,
      authSessions: 0,
      users: 0,
    };
  });
}

/**
 * Permanently deletes a user account and every related record across all
 * tables inside an atomic transaction.
 */
export async function deleteUserAccountAndAllData(
  userId: string,
): Promise<DeletedDataSummary> {
  assertServerOnly("deleteUserAccountAndAllData()");

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    const purged = await purgeInstagramDataTx(tx, userId);

    const magicLinkTokens = await tx.magicLinkToken.deleteMany({
      where: user?.email
        ? { OR: [{ userId }, { email: user.email }] }
        : { userId },
    });
    const authSessions = await tx.authSession.deleteMany({
      where: { userId },
    });
    const users = await tx.user.deleteMany({
      where: { id: userId },
    });

    return {
      ...purged,
      magicLinkTokens: magicLinkTokens.count,
      authSessions: authSessions.count,
      users: users.count,
    };
  });
}
