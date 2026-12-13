import Link from "next/link";
import { ArrowRight, KeyRound, Lock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { siteConfig } from "@/config";

const PRIVACY_PILLARS = [
  {
    icon: Lock,
    title: "No Password Access",
    description:
      "We never ask for your Instagram password. Official access will use Meta's permissioned OAuth flow.",
  },
  {
    icon: Trash2,
    title: "No Permanent File Storage",
    description:
      "Uploaded data archives are designed for transient processing only and are never stored permanently.",
  },
  {
    icon: KeyRound,
    title: "Transparent Scope",
    description:
      "Reports only display metrics backed by the real data fields present in your export or granted permissions.",
  },
] as const;

/**
 * Landing page privacy & data security commitment summary.
 */
export function PrivacySection() {
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <Card className="rounded-3xl border border-border/70 bg-card/70 p-6 ring-0 sm:p-10">
          <CardContent className="space-y-8 p-0">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-xl space-y-3">
                <p className="font-mono text-xs font-medium uppercase tracking-widest text-orange-300">
                  Privacy &amp; Security
                </p>
                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  Built with respect for your personal data
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Your social history belongs to you. InstaWrapp is architected
                  around explicit consent, minimal retention, and clear
                  boundaries.
                </p>
              </div>

              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href={siteConfig.routes.privacy} />}
                className="w-fit rounded-full"
              >
                Read Privacy Overview
                <ArrowRight className="size-4" />
              </Button>
            </div>

            <div className="grid gap-6 border-t border-border/60 pt-8 md:grid-cols-3">
              {PRIVACY_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.title} className="space-y-2.5">
                    <div className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-muted/50 text-pink-300">
                      <Icon className="size-4" />
                    </div>
                    <h3 className="text-base font-medium text-foreground">
                      {pillar.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
