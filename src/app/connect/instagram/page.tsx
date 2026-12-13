import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { OAuthPlaceholderCard } from "@/components/connect";
import { AppShell } from "@/components/layout";
import { FadeIn } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config";

export const metadata: Metadata = {
  title: "Connect Instagram (OAuth Preview)",
  description:
    "Frontend placeholder for Meta's official Instagram OAuth authorization workflow.",
};

/**
 * Instagram OAuth placeholder page (`/connect/instagram`).
 */
export default function ConnectInstagramPage() {
  return (
    <AppShell>
      <section className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <FadeIn>
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href={siteConfig.routes.connect} />}
            className="mb-6 -ml-2 rounded-full text-muted-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to Connection Methods
          </Button>

          <div className="mb-8 space-y-2">
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-purple-400">
              Option A · OAuth Placeholder
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Continue with Instagram
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Preview how official Meta authorization will work once backend
              OAuth integration is enabled.
            </p>
          </div>
        </FadeIn>

        <FadeIn delay={0.06}>
          <OAuthPlaceholderCard />
        </FadeIn>
      </section>
    </AppShell>
  );
}
