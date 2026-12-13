import {
  BarChart3,
  Clock,
  Film,
  Heart,
  ImagePlus,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { HoverCard } from "@/components/shared";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface DiscoveryItem {
  readonly title: string;
  readonly description: string;
  readonly note?: string;
  readonly icon: LucideIcon;
  readonly accentClass: string;
}

const DISCOVERY_ITEMS: readonly DiscoveryItem[] = [
  {
    title: "Time Spent on Instagram",
    description:
      "Understand your active browsing windows, daily rhythm, and peak seasonal months across the year.",
    note: "Shown only when activity timing data is present in your authorized source.",
    icon: Clock,
    accentClass: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  },
  {
    title: "Reels & Posts Activity",
    description:
      "See how your publishing mix evolved across Reels, carousels, photos, and videos month by month.",
    icon: Film,
    accentClass: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  },
  {
    title: "Likes & Comments",
    description:
      "Measure how often you reacted, commented, and sparked conversations with the accounts you follow.",
    icon: Heart,
    accentClass: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  },
  {
    title: "Stories & Uploads",
    description:
      "Track your ephemeral sharing streaks, media upload volume, and most active storytelling days.",
    icon: ImagePlus,
    accentClass: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  },
  {
    title: "Creator Insights",
    description:
      "For eligible creator and business accounts, review reach patterns, format performance, and audience signals.",
    icon: BarChart3,
    accentClass: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  },
  {
    title: "Instagram Personality",
    description:
      "Receive a tailored activity archetype summarizing whether you were a curator, night owl, or reel creator.",
    icon: Sparkles,
    accentClass: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  },
];

/**
 * Overview of the activity categories InstaWrapp is designed to compute.
 */
export function DiscoverSection() {
  return (
    <section id="discover" className="border-b border-border/60 py-20 sm:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-pink-400">
            What You Can Discover
          </p>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Every signal from your year, organized cleanly
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Your final report adapts strictly to the fields available in your
            chosen data source — never fabricated estimates.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {DISCOVERY_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <HoverCard key={item.title}>
                <Card className="h-full rounded-2xl border border-border/70 bg-card/80 ring-0 transition-colors hover:border-border">
                  <CardHeader className="gap-3">
                    <div
                      className={`inline-flex size-10 items-center justify-center rounded-xl border ${item.accentClass}`}
                    >
                      <Icon className="size-5" />
                    </div>
                    <CardTitle className="text-lg font-semibold">
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col justify-between gap-3">
                    <CardDescription className="text-sm leading-relaxed">
                      {item.description}
                    </CardDescription>
                    {item.note && (
                      <p className="rounded-lg border border-border/60 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                        {item.note}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </HoverCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
