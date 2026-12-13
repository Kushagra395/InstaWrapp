import type { ReactNode } from "react";
import { Footer } from "./footer";
import { Navbar } from "./navbar";

interface AppShellProps {
  children: ReactNode;
}

/**
 * Shared page shell composing responsive navigation, content area, and footer.
 */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
