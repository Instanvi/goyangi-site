import type { DeparturePeriod, SortOption } from "@/lib/types";

export const SORT_OPTIONS: readonly SortOption[] = [
  "best",
  "cheapest",
  "fastest",
  "earliest",
] as const;

export function isSortOption(value: string): value is SortOption {
  return (SORT_OPTIONS as readonly string[]).includes(value);
}

export const SORT_LABEL_KEYS = {
  best: "sortBest",
  cheapest: "sortCheapest",
  fastest: "sortFastest",
  earliest: "sortEarliest",
} as const satisfies Record<SortOption, string>;

export const DEPARTURE_PERIODS: readonly DeparturePeriod[] = [
  "morning",
  "afternoon",
  "evening",
] as const;

/** Local hour (0–23) of a departure in Africa/Douala. */
export function getDepartureHour(departureAt: string): number | null {
  const date = new Date(departureAt);
  if (Number.isNaN(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    hourCycle: "h23",
    timeZone: "Africa/Douala",
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value);
  return Number.isFinite(hour) ? hour : null;
}

/**
 * Bucket a real departure into Morning (05–11), Afternoon (12–17), or
 * Evening (18–04). Kept for legacy callers; search UI uses time pickers.
 */
export function getDeparturePeriod(
  departureAt: string,
): DeparturePeriod | null {
  const hour = getDepartureHour(departureAt);
  if (hour === null) return null;
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "afternoon";
  return "evening";
}

/** Minutes since midnight (Africa/Douala) for a departure ISO timestamp. */
export function getDepartureMinutes(departureAt: string): number | null {
  const date = new Date(departureAt);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
    timeZone: "Africa/Douala",
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === "hour")?.value);
  const minute = Number(parts.find((p) => p.type === "minute")?.value);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;
  return hour * 60 + minute;
}

/** Parse `HH:mm` into minutes since midnight. */
export function parseTimeToMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h > 23 || m > 59) return null;
  return h * 60 + m;
}

/** Title-case a bus_category / amenity code for display (vip → VIP, reading_light → Reading light). */
export function formatCatalogCode(code: string): string {
  const normalized = code.trim().toLowerCase();
  if (!normalized) return code;
  if (normalized === "vip") return "VIP";
  return normalized
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Soft chip classes for org bus_category codes on trip cards. */
export function busClassBadgeClass(code: string): string {
  const normalized = code.trim().toLowerCase();
  switch (normalized) {
    case "vip":
      return "bg-primary-50 text-neutral-900 dark:bg-primary-950/40 dark:text-neutral-100";
    case "comfort":
      return "bg-emerald-50 text-neutral-900 dark:bg-emerald-950/40 dark:text-neutral-100";
    case "minibus":
      return "bg-amber-50 text-neutral-900 dark:bg-amber-950/40 dark:text-neutral-100";
    case "standard":
      return "bg-slate-100 text-neutral-900 dark:bg-slate-800 dark:text-neutral-100";
    default:
      return "border border-slate-300 bg-slate-50 text-neutral-900 dark:border-slate-600 dark:bg-slate-800 dark:text-neutral-100";
  }
}

export const CONNECTION_LEG_NUMBERS = [1, 2] as const;

export type ConnectionLegNumber = (typeof CONNECTION_LEG_NUMBERS)[number];
