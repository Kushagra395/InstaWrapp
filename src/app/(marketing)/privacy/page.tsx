import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Lock, ServerOff, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout";
import { FadeIn } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { siteConfig } from "@/config";

export const metadata: Metadata = {
  title: "Privacy & Data Handling",
  description:
    "How InstaWrapp plans to handle authorized Instagram OAuth access and uploaded data export ZIP archives.",
};

/**
 * Basic privacy and data handling overview (`/privacy`).
 */
export default function PrivacyPage() {
  return (
    <AppShell>
      <section className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
        <FadeIn>
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href={siteConfig.routes.home} />}
            className="mb-6 -ml-2 rounded-full text-muted-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to Home
          </Button>

          <div className="space-y-3">
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-pink-400">
              Privacy &amp; Security Overview
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Your Instagram data stays yours
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              This page outlines InstaWrapp&apos;s privacy principles during the
              frontend foundation phase. Formal legal policies will be finalized
              before public launch.
            </p>
          </div>
        </FadeIn>

        <div className="mt-10 grid gap-6">
          <Card
            id="data-handling"
            className="rounded-2xl border border-border/70 bg-card/80 ring-0"
          >
            <CardHeader className="flex-row items-center gap-3">
              <div className="inline-flex size-9 items-center justify-center rounded-lg border border-purple-500/25 bg-purple-500/10 text-purple-300">
                <Lock className="size-4" />
              </div>
              <CardTitle className="text-lg">
                1. Two Authorized Data Pathways
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
              <p>
                <strong className="text-foreground">
                  Official Instagram OAuth (Upcoming):
                </strong>{" "}
                Uses Meta&apos;s standard authorization flow so you never share
                your password with InstaWrapp. Available insights depend on your
                account type and the permissions you grant.
              </p>
              <p>
                <strong className="text-foreground">
                  Instagram Data Export ZIP (Frontend Ready):
                </strong>{" "}
                Allows you to upload an official JSON export downloaded from
                Instagram Accounts Center. In Chunk 2, file selection stays
                strictly in browser memory for validation only.
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-border/70 bg-card/80 ring-0">
            <CardHeader className="flex-row items-center gap-3">
              <div className="inline-flex size-9 items-center justify-center rounded-lg border border-orange-400/25 bg-orange-400/10 text-orange-300">
                <ServerOff className="size-4" />
              </div>
              <CardTitle className="text-lg">
                2. No Permanent File Storage
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-muted-foreground">
              Uploaded ZIP files are never meant to be retained permanently. When
              extraction and analytics pipelines are added in later chunks, raw
              archives will be processed transiently to compute your Wrapped
              metrics without keeping unnecessary copies.
            </CardContent>
          </Card>

          <Card
            id="terms"
            className="rounded-2xl border border-border/70 bg-card/80 ring-0"
          >
            <CardHeader className="flex-row items-center gap-3">
              <div className="inline-flex size-9 items-center justify-center rounded-lg border border-pink-500/25 bg-pink-500/10 text-pink-300">
                <ShieldCheck className="size-4" />
              </div>
              <CardTitle className="text-lg">
                3. Current Phase Notice &amp; Terms Placeholder
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
              <p>
                InstaWrapp is currently in Chunk 2 (frontend structure). No user
                accounts, databases, OAuth tokens, or server-side ZIP parsers are
                active yet.
              </p>
              <p>
                InstaWrapp is an independent project and is not affiliated with,
                sponsored by, or endorsed by Instagram or Meta Platforms, Inc.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>
    </AppShell>
  );
}
