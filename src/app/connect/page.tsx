import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { ZipUploadPanel } from "@/components/connect";
import { AppShell } from "@/components/layout";
import { FadeIn, HoverCard, InstagramIcon } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { siteConfig } from "@/config";

export const metadata: Metadata = {
  title: "Connect Your Data",
  description:
    "Choose between official Instagram authorization or uploading your Instagram data export ZIP archive.",
};

/**
 * Data connection method selection page (`/connect`).
 */
export default function ConnectPage() {
  return (
    <AppShell>
      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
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

          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-pink-400">
              Step 1 · Choose Data Source
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              How would you like to build your Wrapped?
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Pick one of the two supported data pathways below. Both options
              respect strict user authorization and avoid password collection.
            </p>
          </div>
        </FadeIn>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-2">
          {/* Option A: Official Instagram Authorization */}
          <HoverCard>
            <Card className="flex h-full flex-col justify-between rounded-2xl border border-border/70 bg-card/85 ring-0 transition-colors hover:border-purple-500/40">
              <div>
                <CardHeader className="gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex size-11 items-center justify-center rounded-xl border border-purple-500/25 bg-purple-500/10 text-purple-300">
                      <InstagramIcon className="size-5" />
                    </div>
                    <Badge
                      variant="outline"
                      className="border-purple-500/30 bg-purple-500/10 text-purple-200"
                    >
                      Option A · Continue with Instagram
                    </Badge>
                  </div>
                  <CardTitle className="text-xl font-semibold">
                    Continue with Instagram
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed">
                    Connect via Meta&apos;s official authorization screen. You
                    will be redirected to Meta to review and approve read-only
                    access permissions.
                  </CardDescription>
                </CardHeader>

                <CardContent className="mt-2 space-y-4">
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground">
                    <p className="font-medium text-foreground">
                      Important permission note
                    </p>
                    <p className="mt-1">
                      Available statistics depend on your Instagram account type
                      (Personal, Creator, or Business) and the permissions you
                      grant during Meta&apos;s authorization flow.
                    </p>
                  </div>

                  <Button
                    nativeButton={false}
                    render={<Link href={siteConfig.routes.connectInstagram} />}
                    className="h-10 w-full rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 text-sm font-semibold text-white hover:opacity-90 sm:w-auto sm:px-6"
                  >
                    <InstagramIcon className="size-4" />
                    Connect Instagram
                    <ExternalLink className="size-3.5" />
                  </Button>
                </CardContent>
              </div>

              <CardFooter className="mt-6 border-border/60 bg-muted/20 py-3.5 text-xs text-muted-foreground">
                Frontend placeholder route — live Meta OAuth will be connected
                in an upcoming backend chunk.
              </CardFooter>
            </Card>
          </HoverCard>

          {/* Option B: Upload Instagram Data ZIP */}
          <div className="space-y-4">
            <Card className="rounded-2xl border border-border/70 bg-card/85 ring-0">
              <CardHeader className="gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge
                    variant="outline"
                    className="border-orange-400/30 bg-orange-400/10 text-orange-200"
                  >
                    Option B · Upload Instagram Data
                  </Badge>
                  <Button
                    variant="link"
                    size="sm"
                    nativeButton={false}
                    render={<Link href={siteConfig.routes.connectUpload} />}
                    className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground"
                  >
                    Open full upload guide
                    <ArrowRight className="size-3" />
                  </Button>
                </div>
                <CardTitle className="text-xl font-semibold">
                  Upload Instagram Data
                </CardTitle>
                <CardDescription className="text-sm leading-relaxed">
                  Download your archive from{" "}
                  <strong className="font-medium text-foreground">
                    Instagram → Accounts Center → Your information and
                    permissions → Download your information
                  </strong>{" "}
                  and select <strong className="font-medium text-foreground">JSON</strong>{" "}
                  format before uploading the ZIP file here.
                </CardDescription>
              </CardHeader>
            </Card>

            <ZipUploadPanel compact />
          </div>
        </div>
      </section>
    </AppShell>
  );
}
