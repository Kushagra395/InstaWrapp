import "server-only";
import { assertServerOnly, getServerEnv } from "@/config";
import { AppError } from "@/lib/utils";

export interface SendMagicLinkParams {
  readonly toEmail: string;
  readonly magicLinkUrl: string;
  readonly expiresInMinutes: number;
}

export interface MagicLinkMailer {
  sendMagicLink(params: SendMagicLinkParams): Promise<void>;
}

/**
 * Resend REST API email delivery adapter for magic-link authentication.
 * Never fakes email delivery: fails explicitly when RESEND_API_KEY or
 * EMAIL_FROM is missing.
 */
export class ResendMagicLinkMailer implements MagicLinkMailer {
  async sendMagicLink({
    toEmail,
    magicLinkUrl,
    expiresInMinutes,
  }: SendMagicLinkParams): Promise<void> {
    assertServerOnly("ResendMagicLinkMailer");
    const env = getServerEnv();

    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
      throw new AppError(
        "Email delivery provider is not configured. Set RESEND_API_KEY and EMAIL_FROM.",
        "EMAIL_PROVIDER_NOT_CONFIGURED",
        503,
      );
    }

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [toEmail],
        subject: "Sign in to InstaWrapp",
        text: [
          "Click the link below to sign in to InstaWrapp:",
          "",
          magicLinkUrl,
          "",
          `This link expires in ${expiresInMinutes} minutes and can only be used once.`,
          "If you did not request this email, you can safely ignore it.",
        ].join("\n"),
      }),
    });

    if (!response.ok) {
      throw new AppError(
        "Failed to deliver magic-link email via configured provider.",
        "EMAIL_DELIVERY_FAILED",
        502,
      );
    }
  }
}

export function createDefaultMagicLinkMailer(): MagicLinkMailer {
  return new ResendMagicLinkMailer();
}
