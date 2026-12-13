import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { handleApiError } from "@/lib/utils";

/**
 * Returns the authenticated user's session summary or 401 when unauthenticated.
 */
export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { status: 401 },
      );
    }

    return NextResponse.json({
      authenticated: true,
      expiresAt: session.expiresAt.toISOString(),
      user: {
        id: session.user.id,
        email: session.user.email,
        displayName: session.user.displayName,
        timezone: session.user.timezone,
        emailVerifiedAt: session.user.emailVerifiedAt?.toISOString() ?? null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
