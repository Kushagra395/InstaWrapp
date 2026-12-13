import Link from "next/link";
import { ArrowRight, ChevronDown, ShieldCheck, Sparkles } from "lucide-react";
import { FadeIn } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config";

/**
 * Landing page hero introducing InstaWrapp and its primary entry points.
 */
export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-border/60">
      {/* Subtle ambient glow kept restrained for dark-first readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-gradient-to-tr from-purple-600/20 via-pink-500/15 to-orange-400/15 blur-3xl"
      />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col items-start px-4 py-20 sm:px-6 md:py-28 lg:py-32">
        <FadeIn delay={0}>
          <Badge
            variant="outline"
            className="mb-6 h-7 gap-1.5 border-pink-500/30 bg-pink-500/10 px-3 text-xs text-pink-200"
          >
            <Sparkles className="size-3.5 text-orange-300" />
            Annual Instagram Activity Insights
          </Badge>
        </FadeIn>

        <FadeIn delay={0.05}>
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Your year on Instagram,{" "}
            <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-orange-300 bg-clip-text text-transparent">
              unwrapped with clarity.
            </span>
          </h1>
        </FadeIn>

        <FadeIn delay={0.1}>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            InstaWrapp transforms your authorized Instagram activity into a
            personalized annual summary — covering Reels, posts, interactions,
            stories, and creator patterns using either official OAuth or your
            Instagram data export ZIP.
          </p>
        </FadeIn>

        <FadeIn delay={0.15}>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href={siteConfig.routes.connect} />}
              className="h-11 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 px-6 text-sm font-semibold text-white shadow-lg shadow-pink-500/15 hover:opacity-90"
            >
              Get My Instagram Wrapped
              <ArrowRight className="size-4" />
            </Button>

            <Button
              variant="outline"
              size="lg"
              nativeButton={false}
              render={<Link href={siteConfig.routes.howItWorks} />}
              className="h-11 rounded-full border-border/80 bg-card/60 px-6 text-sm font-medium hover:bg-muted"
            >
              How It Works
              <ChevronDown className="size-4 text-muted-foreground" />
            </Button>
          </div>
        </FadeIn>

        <FadeIn delay={0.2}>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-emerald-400" />
              User-authorized data only
            </span>
            <span>Supports official OAuth &amp; ZIP export uploads</span>
            <span>No password collection</span>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
