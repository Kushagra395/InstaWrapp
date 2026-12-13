"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Info, ShieldAlert } from "lucide-react";
import { InstagramIcon } from "@/components/shared";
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
 * Interactive OAuth placeholder card.
 * Explicitly avoids faking login, tokens, or Meta redirects until backend OAuth
 * is implemented in a later chunk.
 */
export function OAuthPlaceholderCard() {
  const [previewRequested, setPreviewRequested] = useState(false);

  return (
    <Card className="rounded-2xl border border-border/70 bg-card/85 ring-0">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex size-11 items-center justify-center rounded-xl border border-purple-500/25 bg-purple-500/10 text-purple-300">
            <InstagramIcon className="size-5" />
          </div>
          <Badge
            variant="outline"
            className="border-purple-500/30 bg-purple-500/10 text-purple-200"
          >
            OAuth Placeholder · Not Connected
          </Badge>
        </div>
        <CardTitle className="text-xl font-semibold">
          Official Instagram Authorization
        </CardTitle>
        <CardDescription className="text-sm leading-relaxed">
          When enabled, clicking &ldquo;Connect Instagram&rdquo; will redirect
          you to Meta&apos;s official OAuth consent page to grant read-only
          permissions.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="rounded-xl border border-border/60 bg-muted/30 p-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">
            Account type &amp; permission notice
          </p>
          <p className="mt-1.5 text-xs leading-relaxed">
            Available metrics via Meta&apos;s official APIs depend strictly on
            your Instagram account type (Personal, Creator, or Business) and the
            specific permissions you approve during authorization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            onClick={() => setPreviewRequested(true)}
            className="h-10 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 px-5 text-sm font-semibold text-white hover:opacity-90"
          >
            <InstagramIcon className="size-4" />
            Connect Instagram
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={siteConfig.routes.connectUpload} />}
            className="h-10 rounded-full"
          >
            Use ZIP Upload Instead
            <ArrowRight className="size-4" />
          </Button>
        </div>

        {previewRequested && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-purple-500/30 bg-purple-500/10 p-3.5 text-xs text-purple-100"
          >
            <Info className="mt-0.5 size-4 shrink-0 text-purple-300" />
            <div className="space-y-1">
              <p className="font-medium">
                Meta OAuth redirect is not active in Chunk 2
              </p>
              <p className="leading-relaxed text-purple-200/85">
                This frontend placeholder confirms the interaction route works.
                No login was simulated and no OAuth tokens or API calls were
                created. Real Meta OAuth integration will be added in a later
                backend chunk.
              </p>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="gap-2 border-border/60 bg-muted/20 py-3.5 text-xs text-muted-foreground">
        <ShieldAlert className="size-4 shrink-0 text-orange-300" />
        <span>
          InstaWrapp will never prompt for your raw Instagram password.
        </span>
      </CardFooter>
    </Card>
  );
}
