"use client";

import type { BookingKind } from "@/lib/types";
import { cn } from "@/lib/utils";

interface BookingKindBadgeProps {
  kind: BookingKind;
  label: string;
  hint?: string;
  onDark?: boolean;
  className?: string;
}

/** Shared explicit badge distinguishing Booking (pay now) vs Reservation (seat hold). */
export function BookingKindBadge({
  kind,
  label,
  hint,
  onDark = false,
  className,
}: BookingKindBadgeProps) {
  return (
    <span
      title={hint}
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide",
        onDark
          ? "bg-white/15 text-white"
          : kind === "reservation"
            ? "border border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200"
            : "border border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200",
        className
      )}
    >
      {hint ? `${label} · ${hint}` : label}
    </span>
  );
}
