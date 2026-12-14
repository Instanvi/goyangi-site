import type { Amenity, BusClass, DeparturePeriod, SortOption } from "@/lib/types";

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

export const BUS_CLASS_OPTIONS: readonly { value: BusClass; label: string }[] = [
  { value: "standard", label: "Standard" },
  { value: "vip", label: "VIP" },
] as const;

export const FILTER_AMENITIES: readonly Amenity[] = [
  "ac",
  "wifi",
  "usb",
  "toilet",
  "reclining",
] as const;

export const CONNECTION_LEG_NUMBERS = [1, 2] as const;

export type ConnectionLegNumber = (typeof CONNECTION_LEG_NUMBERS)[number];
