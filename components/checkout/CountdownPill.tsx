"use client";

import { useCountdown } from "@/lib/hooks/use-countdown";
import { formatCountdown } from "@/features/bookings/lib/kind";
import { cn } from "@/lib/utils";

interface CountdownPillProps {
  expiresAt?: string | number | Date | null;
  label: (formatted: string) => string;
  expiredLabel?: string;
  className?: string;
}

/**
 * Isolated leaf timer component so 1-second ticks only re-render this pill,
 * never the surrounding row or page.
 */
export function CountdownPill({
  expiresAt,
  label,
  expiredLabel,
  className,
}: CountdownPillProps) {
  const secondsLeft = useCountdown(expiresAt);
  if (secondsLeft === null) return null;

  const expired = secondsLeft <= 0;
  if (expired && !expiredLabel) return null;

  return (
    <span
      className={cn(
        "tabular-nums inline-flex rounded-md px-2.5 py-0.5 text-[11px] font-medium",
        expired
          ? "bg-muted text-muted-foreground"
          : "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200",
        className
      )}
    >
      {expired ? expiredLabel : label(formatCountdown(secondsLeft))}
    </span>
  );
}
