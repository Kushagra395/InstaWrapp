import Link from "next/link";
import { BrandLogo } from "@/components/shared";
import { siteConfig } from "@/config";

/**
 * Site footer with product navigation and legal placeholders.
 */
export function Footer() {
  return (
    <footer className="border-t border-border/70 bg-background">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="space-y-3">
          <BrandLogo />
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            {siteConfig.description}
          </p>
          <p className="text-xs text-muted-foreground/80">
            Not affiliated with or endorsed by Instagram or Meta Platforms, Inc.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
            Product
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {siteConfig.footerLinks.product.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="transition-colors hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
            Privacy &amp; Legal
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {siteConfig.footerLinks.legal.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="transition-colors hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-border/50">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© 2026 InstaWrapp. Built in public.</p>
          <p>Frontend Foundation · Dual-source architecture</p>
        </div>
      </div>
    </footer>
  );
}
