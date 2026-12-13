"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config";

/**
 * Primary responsive site navigation header.
 */
export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandLogo />

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {siteConfig.navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Button
            size="sm"
            nativeButton={false}
            render={<Link href={siteConfig.routes.connect} />}
            className="h-9 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 px-4 text-xs font-semibold text-white hover:opacity-90"
          >
            Get My Wrapped
            <ArrowRight className="size-3.5" />
          </Button>
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </Button>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-menu"
          className="border-t border-border/60 bg-background px-4 py-4 md:hidden"
        >
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-3"
          >
            {siteConfig.navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2">
              <Button
                nativeButton={false}
                render={
                  <Link
                    href={siteConfig.routes.connect}
                    onClick={() => setMobileOpen(false)}
                  />
                }
                className="h-10 w-full rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 text-sm font-semibold text-white hover:opacity-90"
              >
                Get My Instagram Wrapped
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
