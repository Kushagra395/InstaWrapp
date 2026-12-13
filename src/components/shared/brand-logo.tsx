import Link from "next/link";
import { siteConfig } from "@/config";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  className?: string;
}

/**
 * InstaWrapp brand mark and wordmark.
 */
export function BrandLogo({
  href = siteConfig.routes.home,
  className,
}: BrandLogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="relative flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 p-[1.5px] shadow-sm shadow-pink-500/20"
      >
        <span className="flex size-full items-center justify-center rounded-[10.5px] bg-background">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="size-4"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient
                id="instawrapp-mark-grad"
                x1="2"
                y1="2"
                x2="22"
                y2="22"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#A855F7" />
                <stop offset="0.5" stopColor="#EC4899" />
                <stop offset="1" stopColor="#FB923C" />
              </linearGradient>
            </defs>
            <rect
              x="3.25"
              y="3.25"
              width="17.5"
              height="17.5"
              rx="5.25"
              stroke="url(#instawrapp-mark-grad)"
              strokeWidth="2"
            />
            <path
              d="M8.5 15.5L11.2 10.2L13.6 13.4L16 8.5"
              stroke="url(#instawrapp-mark-grad)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </span>
      <span className="text-base font-semibold tracking-tight text-foreground">
        Insta<span className="text-pink-400">Wrapp</span>
      </span>
    </Link>
  );
}
