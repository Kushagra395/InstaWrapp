import "server-only";
import { z } from "zod";
import { assertServerOnly, getClientEnv } from "@/config";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/utils";
import {
  createDefaultMagicLinkMailer,
  type MagicLinkMailer,
} from "./mailer";
import { generateOpaqueToken, hashOpaqueToken } from "./tokens";

export const MAGIC_LINK_TTL_MINUTES = 15;
export const SESSION_TTL_DAYS = 14;

const emailSchema = z.email("Please enter a valid email address.");

export interface AuthenticatedUser {
  readonly id: string;
  readonly email: string;
  readonly displayName: string | null;
  readonly timezone: string;
  readonly emailVerifiedAt: Date | null;
}

export interface AuthenticatedSession {
  readonly sessionId: string;
  readonly user: AuthenticatedUser;
  readonly expiresAt: Date;
}

export interface RequestMagicLinkInput {
  readonly email: string;
  readonly appBaseUrl?: string;
  readonly mailer?: MagicLinkMailer;
  readonly authSecret?: string;
}

export interface RequestMagicLinkResult {
  readonly email: string;
  readonly expiresAt: Date;
}

/**
 * Issues a single-use email magic link and dispatches it via the configured
 * email provider. Never fakes delivery if email sending fails or is unconfigured.
 */
export async function requestMagicLink({
  email,
  appBaseUrl,
  mailer = createDefaultMagicLinkMailer(),
  authSecret,
}: RequestMagicLinkInput): Promise<RequestMagicLinkResult> {
  assertServerOnly("requestMagicLink()");

  const normalizedEmail = emailSchema.parse(email.trim().toLowerCase());
  const rawToken = generateOpaqueToken();
  const tokenHash = hashOpaqueToken(rawToken, "magic-link", authSecret);
  const expiresAt = new Date(
    Date.now() + MAGIC_LINK_TTL_MINUTES * 60 * 1000,
  );

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  const createdToken = await prisma.magicLinkToken.create({
    data: {
      email: normalizedEmail,
      userId: existingUser?.id ?? null,
      tokenHash,
      expiresAt,
    },
    select: { id: true },
  });

  const baseUrl = (
    appBaseUrl ?? getClientEnv().NEXT_PUBLIC_APP_URL
  ).replace(/\/$/, "");
  const magicLinkUrl = `${baseUrl}/api/auth/magic-link/verify?token=${encodeURIComponent(rawToken)}`;

  try {
    await mailer.sendMagicLink({
      toEmail: normalizedEmail,
      magicLinkUrl,
      expiresInMinutes: MAGIC_LINK_TTL_MINUTES,
    });
  } catch (error) {
    // Clean up unconsumed token if delivery did not succeed
    await prisma.magicLinkToken
      .delete({ where: { id: createdToken.id } })
      .catch(() => undefined);
    throw error;
  }

  return {
    email: normalizedEmail,
    expiresAt,
  };
}

export interface VerifyMagicLinkInput {
  readonly rawToken: string;
  readonly userAgent?: string | null;
  readonly authSecret?: string;
  readonly sessionTtlMs?: number;
}

export interface VerifyMagicLinkResult {
  readonly session: AuthenticatedSession;
  readonly rawSessionToken: string;
}

/**
 * Atomically verifies a magic-link token, registers or logs in the user, marks
 * their email verified, and issues an expiring server-side session.
 */
export async function verifyMagicLink({
  rawToken,
  userAgent,
  authSecret,
  sessionTtlMs = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
}: VerifyMagicLinkInput): Promise<VerifyMagicLinkResult> {
  assertServerOnly("verifyMagicLink()");

  const trimmedToken = rawToken.trim();
  if (!trimmedToken) {
    throw new AppError(
      "Magic-link token is required.",
      "INVALID_MAGIC_LINK_TOKEN",
      400,
    );
  }

  const magicTokenHash = hashOpaqueToken(
    trimmedToken,
    "magic-link",
    authSecret,
  );
  const rawSessionToken = generateOpaqueToken();
  const sessionTokenHash = hashOpaqueToken(
    rawSessionToken,
    "session",
    authSecret,
  );

  const now = new Date();
  const sessionExpiresAt = new Date(now.getTime() + sessionTtlMs);

  return prisma.$transaction(async (tx) => {
    const tokenRecord = await tx.magicLinkToken.findUnique({
      where: { tokenHash: magicTokenHash },
    });

    if (
      !tokenRecord ||
      tokenRecord.consumedAt !== null ||
      tokenRecord.expiresAt <= now
    ) {
      throw new AppError(
        "This sign-in link is invalid or has expired.",
        "INVALID_OR_EXPIRED_MAGIC_LINK",
        401,
      );
    }

    // Atomic compare-and-set prevents concurrent replay of the same link
    const claimResult = await tx.magicLinkToken.updateMany({
      where: {
        id: tokenRecord.id,
        consumedAt: null,
        expiresAt: { gt: now },
      },
      data: { consumedAt: now },
    });

    if (claimResult.count !== 1) {
      throw new AppError(
        "This sign-in link has already been used.",
        "MAGIC_LINK_ALREADY_USED",
        401,
      );
    }

    const existingUser = await tx.user.findUnique({
      where: { email: tokenRecord.email },
      select: {
        id: true,
        email: true,
        displayName: true,
        timezone: true,
        emailVerifiedAt: true,
      },
    });

    const user = existingUser
      ? await tx.user.update({
          where: { id: existingUser.id },
          data: {
            emailVerifiedAt: existingUser.emailVerifiedAt ?? now,
          },
          select: {
            id: true,
            email: true,
            displayName: true,
            timezone: true,
            emailVerifiedAt: true,
          },
        })
      : await tx.user.create({
          data: {
            email: tokenRecord.email,
            emailVerifiedAt: now,
          },
          select: {
            id: true,
            email: true,
            displayName: true,
            timezone: true,
            emailVerifiedAt: true,
          },
        });

    if (!tokenRecord.userId) {
      await tx.magicLinkToken.update({
        where: { id: tokenRecord.id },
        data: { userId: user.id },
      });
    }

    const createdSession = await tx.authSession.create({
      data: {
        userId: user.id,
        tokenHash: sessionTokenHash,
        expiresAt: sessionExpiresAt,
        userAgent: userAgent ? userAgent.slice(0, 512) : null,
      },
      select: {
        id: true,
        expiresAt: true,
      },
    });

    return {
      rawSessionToken,
      session: {
        sessionId: createdSession.id,
        expiresAt: createdSession.expiresAt,
        user: {
          id: user.id,
          email: user.email ?? tokenRecord.email,
          displayName: user.displayName,
          timezone: user.timezone,
          emailVerifiedAt: user.emailVerifiedAt,
        },
      },
    };
  });
}

/**
 * Validates a raw session token against PostgreSQL and rejects expired or
 * revoked sessions.
 */
export async function validateSessionToken(
  rawSessionToken: string,
  authSecret?: string,
): Promise<AuthenticatedSession | null> {
  assertServerOnly("validateSessionToken()");

  const trimmed = rawSessionToken.trim();
  if (!trimmed) {
    return null;
  }

  const tokenHash = hashOpaqueToken(trimmed, "session", authSecret);
  const now = new Date();

  const record = await prisma.authSession.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      expiresAt: true,
      revokedAt: true,
      lastActiveAt: true,
      user: {
        select: {
          id: true,
          email: true,
          displayName: true,
          timezone: true,
          emailVerifiedAt: true,
        },
      },
    },
  });

  if (
    !record ||
    record.revokedAt !== null ||
    record.expiresAt <= now ||
    !record.user.email
  ) {
    return null;
  }

  // Throttle lastActiveAt writes to at most once every 5 minutes
  if (now.getTime() - record.lastActiveAt.getTime() > 5 * 60 * 1000) {
    await prisma.authSession
      .update({
        where: { id: record.id },
        data: { lastActiveAt: now },
      })
      .catch(() => undefined);
  }

  return {
    sessionId: record.id,
    expiresAt: record.expiresAt,
    user: {
      id: record.user.id,
      email: record.user.email,
      displayName: record.user.displayName,
      timezone: record.user.timezone,
      emailVerifiedAt: record.user.emailVerifiedAt,
    },
  };
}

/**
 * Revokes a single session token on logout.
 */
export async function revokeSessionToken(
  rawSessionToken: string,
  authSecret?: string,
): Promise<boolean> {
  assertServerOnly("revokeSessionToken()");

  const trimmed = rawSessionToken.trim();
  if (!trimmed) {
    return false;
  }

  const tokenHash = hashOpaqueToken(trimmed, "session", authSecret);
  const result = await prisma.authSession.updateMany({
    where: {
      tokenHash,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });

  return result.count > 0;
}
