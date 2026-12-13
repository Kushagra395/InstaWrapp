import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  revokeSessionToken,
} from "@/lib/auth";
import { handleApiError } from "@/lib/utils";

/**
 * Revokes the caller's active session in PostgreSQL and clears the cookie.
 */
export async function POST() {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (rawToken) {
      await revokeSessionToken(rawToken);
    }

    const response = NextResponse.json({ loggedOut: true });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
