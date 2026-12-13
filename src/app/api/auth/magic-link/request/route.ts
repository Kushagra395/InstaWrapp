import { NextResponse } from "next/server";
import { z } from "zod";
import { requestMagicLink } from "@/lib/auth";
import { handleApiError } from "@/lib/utils";

const requestSchema = z.object({
  email: z.email("Please enter a valid email address."),
});

/**
 * Requests a single-use magic-link sign-in email.
 * Fails transparently (HTTP 503) if the email provider is not configured.
 */
export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const { email } = requestSchema.parse(body);

    const origin = new URL(request.url).origin;
    const result = await requestMagicLink({
      email,
      appBaseUrl: origin,
    });

    return NextResponse.json(
      {
        sent: true,
        email: result.email,
        expiresAt: result.expiresAt.toISOString(),
      },
      { status: 200 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
