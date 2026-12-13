import "server-only";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { assertServerOnly, getServerEnv } from "@/config";
import { AppError } from "@/lib/utils";
import {
  validateSessionToken,
  type AuthenticatedSession,
} from "./service";

export const SESSION_COOKIE_NAME = "instawrapp_session";

/**
 * Attaches an HTTP-only, SameSite=Lax session cookie to a NextResponse.
 */
export function setSessionCookie(
  response: NextResponse,
  rawSessionToken: string,
  expiresAt: Date,
): void {
  assertServerOnly("setSessionCookie()");
  const env = getServerEnv();

  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: rawSessionToken,
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/**
 * Clears the session cookie from a NextResponse.
 */
export function clearSessionCookie(response: NextResponse): void {
  assertServerOnly("clearSessionCookie()");
  const env = getServerEnv();

  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Reads and validates the current user session from Next.js request cookies.
 */
export async function getCurrentSession(): Promise<AuthenticatedSession | null> {
  assertServerOnly("getCurrentSession()");
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    return null;
  }

  return validateSessionToken(rawToken);
}

/**
 * Server-side authorization guard. Throws 401 UNAUTHORIZED if unauthenticated.
 */
export async function requireAuthSession(): Promise<AuthenticatedSession> {
  const session = await getCurrentSession();
  if (!session) {
    throw new AppError("Authentication required.", "UNAUTHORIZED", 401);
  }
  return session;
}
