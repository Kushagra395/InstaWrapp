import { NextResponse } from "next/server";
import { setSessionCookie, verifyMagicLink } from "@/lib/auth";
import { handleApiError } from "@/lib/utils";

/**
 * Verifies a single-use magic-link token, registers or signs in the user, and
 * sets an HTTP-only session cookie.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const rawToken = url.searchParams.get("token") ?? "";
    const userAgent = request.headers.get("user-agent");

    const { session, rawSessionToken } = await verifyMagicLink({
      rawToken,
      userAgent,
    });

    const acceptsJson =
      request.headers.get("accept")?.includes("application/json") ?? false;

    const response = acceptsJson
      ? NextResponse.json({
          authenticated: true,
          user: {
            id: session.user.id,
            email: session.user.email,
            displayName: session.user.displayName,
            timezone: session.user.timezone,
            emailVerifiedAt: session.user.emailVerifiedAt?.toISOString() ?? null,
          },
          expiresAt: session.expiresAt.toISOString(),
        })
      : NextResponse.redirect(new URL("/connect", url.origin));

    setSessionCookie(response, rawSessionToken, session.expiresAt);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
