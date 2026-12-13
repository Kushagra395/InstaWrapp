/**
 * Static application metadata, canonical route definitions, and navigation links.
 */
export const siteConfig = {
  name: "InstaWrapp",
  tagline: "Your year on Instagram, thoughtfully unwrapped.",
  description:
    "Generate a personalized annual Instagram activity report from your official account permissions or exported data archive.",
  routes: {
    home: "/",
    howItWorks: "/#how-it-works",
    discover: "/#discover",
    connect: "/connect",
    connectInstagram: "/connect/instagram",
    connectUpload: "/connect/upload",
    privacy: "/privacy",
    healthApi: "/api/health",
  },
  navLinks: [
    { label: "Discover", href: "/#discover" },
    { label: "How It Works", href: "/#how-it-works" },
    { label: "Privacy", href: "/privacy" },
  ],
  footerLinks: {
    product: [
      { label: "Get Wrapped", href: "/connect" },
      { label: "Connect Instagram", href: "/connect/instagram" },
      { label: "Upload Data ZIP", href: "/connect/upload" },
      { label: "How It Works", href: "/#how-it-works" },
    ],
    legal: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Use (Placeholder)", href: "/privacy#terms" },
      { label: "Data Handling", href: "/privacy#data-handling" },
    ],
  },
} as const;

export type SiteConfig = typeof siteConfig;
