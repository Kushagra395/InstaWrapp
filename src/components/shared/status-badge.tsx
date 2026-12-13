import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  label: string;
  className?: string;
}

/**
 * Lightweight status indicator using Lucide icons and Tailwind tokens.
 */
export function StatusBadge({ label, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-medium text-foreground",
        className,
      )}
    >
      <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
      {label}
    </span>
  );
}
