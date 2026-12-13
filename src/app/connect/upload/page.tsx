import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileJson } from "lucide-react";
import { ZipUploadPanel } from "@/components/connect";
import { AppShell } from "@/components/layout";
import { FadeIn } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { siteConfig } from "@/config";

export const metadata: Metadata = {
  title: "Upload Instagram Export ZIP",
  description:
    "Select and validate your Instagram JSON export ZIP archive in preparation for Wrapped processing.",
};

const EXPORT_STEPS = [
  "Open Instagram Settings and navigate to Accounts Center.",
  "Select Your information and permissions → Download your information.",
  "Choose your Instagram profile and select Some or All of your information.",
  "Pick JSON as the format (not HTML), download the ZIP, and select it below.",
] as const;

/**
 * Dedicated ZIP archive upload page (`/connect/upload`).
 */
export default function ConnectUploadPage() {
  return (
    <AppShell>
      <section className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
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
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-orange-300">
              Option B · Data Export Upload
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Upload your Instagram Data ZIP
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Use your official Instagram data archive to unlock comprehensive
              annual insights without needing a Creator or Business account.
            </p>
          </div>
        </FadeIn>

        <div className="grid gap-6">
          <FadeIn delay={0.05}>
            <Card className="rounded-2xl border border-border/70 bg-card/75 ring-0">
              <CardHeader className="flex-row items-center gap-3">
                <div className="inline-flex size-9 items-center justify-center rounded-lg border border-orange-400/25 bg-orange-400/10 text-orange-300">
                  <FileJson className="size-4" />
                </div>
                <CardTitle className="text-base font-semibold">
                  How to download your Instagram data
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-2 text-sm text-muted-foreground">
                  {EXPORT_STEPS.map((step, index) => (
                    <li key={step} className="flex items-start gap-2.5">
                      <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-muted font-mono text-xs text-foreground">
                        {index + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </FadeIn>

          <FadeIn delay={0.1}>
            <ZipUploadPanel />
          </FadeIn>
        </div>
      </section>
    </AppShell>
  );
}
