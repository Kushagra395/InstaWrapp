import Link from "next/link";
import { ArrowRight, FileArchive } from "lucide-react";
import { HoverCard, InstagramIcon } from "@/components/shared";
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

/**
 * Explains the two supported data connection pathways.
 */
export function MethodsSection() {
  return (
    <section
      id="how-it-works"
      className="border-b border-border/60 py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-purple-400">
            How It Works
          </p>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Two ways to generate your Wrapped
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Choose the workflow that fits your account type and comfort level.
            Both options feed into the same analytics pipeline.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <HoverCard>
            <Card className="flex h-full flex-col justify-between rounded-2xl border border-border/70 bg-card/85 ring-0 transition-colors hover:border-purple-500/40">
              <div>
                <CardHeader className="gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex size-11 items-center justify-center rounded-xl border border-purple-500/25 bg-purple-500/10 text-purple-300">
                      <InstagramIcon className="size-5" />
                    </div>
                    <Badge
                      variant="outline"
                      className="border-purple-500/30 bg-purple-500/10 text-purple-200"
                    >
                      Option A · Official OAuth
                    </Badge>
                  </div>
                  <CardTitle className="text-xl font-semibold">
                    Continue with Instagram
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed">
                    Authorize InstaWrapp through Meta&apos;s official login and
                    permissions screen without sharing your password.
                  </CardDescription>
                </CardHeader>

                <CardContent className="mt-2 space-y-2.5 text-sm text-muted-foreground">
                  <p>
                    • Ideal for Creator and Business accounts seeking media and
                    engagement insights.
                  </p>
                  <p>
                    • Available metrics depend on your Instagram account type
                    and approved permissions.
                  </p>
                </CardContent>
              </div>

              <CardFooter className="mt-6 justify-between border-border/60 bg-muted/30 py-4">
                <span className="text-xs text-muted-foreground">
                  OAuth integration scheduled in upcoming backend phase
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link href={siteConfig.routes.connectInstagram} />}
                  className="rounded-full"
                >
                  Preview Flow
                  <ArrowRight className="size-3.5" />
                </Button>
              </CardFooter>
            </Card>
          </HoverCard>

          <HoverCard>
            <Card className="flex h-full flex-col justify-between rounded-2xl border border-border/70 bg-card/85 ring-0 transition-colors hover:border-orange-400/40">
              <div>
                <CardHeader className="gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex size-11 items-center justify-center rounded-xl border border-orange-400/25 bg-orange-400/10 text-orange-300">
                      <FileArchive className="size-5" />
                    </div>
                    <Badge
                      variant="outline"
                      className="border-orange-400/30 bg-orange-400/10 text-orange-200"
                    >
                      Option B · Data Archive
                    </Badge>
                  </div>
                  <CardTitle className="text-xl font-semibold">
                    Upload Instagram Data ZIP
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed">
                    Request your official JSON data export from Instagram
                    Accounts Center and upload the ZIP archive directly.
                  </CardDescription>
                </CardHeader>

                <CardContent className="mt-2 space-y-2.5 text-sm text-muted-foreground">
                  <p>
                    • Works for personal, private, creator, and business
                    accounts alike.
                  </p>
                  <p>
                    • Unlocks deep historical activity including likes,
                    comments, stories, and interaction history.
                  </p>
                </CardContent>
              </div>

              <CardFooter className="mt-6 justify-between border-border/60 bg-muted/30 py-4">
                <span className="text-xs text-muted-foreground">
                  ZIP selection UI ready · extraction coming next
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link href={siteConfig.routes.connectUpload} />}
                  className="rounded-full"
                >
                  Open Uploader
                  <ArrowRight className="size-3.5" />
                </Button>
              </CardFooter>
            </Card>
          </HoverCard>
        </div>

        <div className="mt-10 flex justify-center">
          <Button
            size="lg"
            nativeButton={false}
            render={<Link href={siteConfig.routes.connect} />}
            className="h-11 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 px-7 text-sm font-semibold text-white hover:opacity-90"
          >
            Choose Your Connection Method
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
