import {
  DiscoverSection,
  HeroSection,
  MethodsSection,
  PrivacySection,
} from "@/components/landing";
import { AppShell } from "@/components/layout";

/**
 * Primary InstaWrapp landing page (`/`).
 */
export default function LandingPage() {
  return (
    <AppShell>
      <HeroSection />
      <DiscoverSection />
      <MethodsSection />
      <PrivacySection />
    </AppShell>
  );
}
