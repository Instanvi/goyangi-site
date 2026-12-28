import {
  formatCatalogCode,
  getDepartureMinutes,
  parseTimeToMinutes,
} from "@/features/trips/constants";
import type { Amenity, AmenityCatalogItem, BusClass, OnlineTrip } from "@/lib/types";
import { addDaysISO } from "@/lib/utils";

export interface TripFilters {
  departAfter: string;
  departBefore: string;
  classes: BusClass[];
  operators: string[];
  amenities: Amenity[];
  /** `null` = no limit. */
  priceLimit: number | null;
}

export const EMPTY_FILTERS: TripFilters = {
  departAfter: "",
  departBefore: "",
  classes: [],
  operators: [],
  amenities: [],
  priceLimit: null,
};

export function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
}

export function hasDepartureTimeFilter(filters: TripFilters) {
  return (
    parseTimeToMinutes(filters.departAfter) !== null ||
    parseTimeToMinutes(filters.departBefore) !== null
  );
}

export function countActiveFilters(filters: TripFilters) {
  return (
    (hasDepartureTimeFilter(filters) ? 1 : 0) +
    filters.classes.length +
    filters.operators.length +
    filters.amenities.length +
    (filters.priceLimit !== null ? 1 : 0)
  );
}

export function filterTrips(trips: OnlineTrip[], filters: TripFilters) {
  const after = parseTimeToMinutes(filters.departAfter);
  const before = parseTimeToMinutes(filters.departBefore);
  const { classes, operators, amenities, priceLimit } = filters;

  return trips.filter((trip) => {
    if (after !== null || before !== null) {
      const mins = getDepartureMinutes(trip.departureAt);
      if (mins === null) return false;
      if (after !== null && mins < after) return false;
      if (before !== null && mins > before) return false;
    }
    if (classes.length > 0 && !classes.includes(trip.busClass?.trim().toLowerCase())) {
      return false;
    }
    if (
      operators.length > 0 &&
      !operators.includes(trip.organizationId) &&
      !operators.includes(trip.organizationSlug)
    ) {
      return false;
    }
    if (!amenities.every((a) => trip.amenities.includes(a))) return false;
    return priceLimit === null || trip.priceMinor <= priceLimit;
  });
}

function bestScore(trip: OnlineTrip) {
  return (
    trip.priceMinor / 1000 +
    trip.estimatedDurationMin / 60 -
    (trip.organizationRating ?? 4.5)
  );
}

export function sortTrips(
  trips: OnlineTrip[],
  sort: string,
  groupByDay?: Map<string, string>
) {
  const sorted = [...trips];
  if (sort === "cheapest") {
    sorted.sort((a, b) => a.priceMinor - b.priceMinor);
  } else if (sort === "fastest") {
    sorted.sort((a, b) => a.estimatedDurationMin - b.estimatedDurationMin);
  } else if (sort === "earliest") {
    sorted.sort((a, b) => a.departureAt.localeCompare(b.departureAt));
  } else {
    sorted.sort((a, b) => bestScore(a) - bestScore(b));
  }
  if (groupByDay) {
    // Group by day (stable sort keeps the chosen order inside each day).
    sorted.sort((a, b) =>
      (groupByDay.get(a.id) ?? "").localeCompare(groupByDay.get(b.id) ?? "")
    );
  }
  return sorted;
}

/** Bus classes present on the current search results (org category codes). */
export function busClassOptionsFor(trips: OnlineTrip[]) {
  const counts = new Map<string, number>();
  for (const trip of trips) {
    const code = trip.busClass?.trim().toLowerCase();
    if (code) counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([value, count]) => ({ value, count, label: formatCatalogCode(value) }));
}

/**
 * Amenity chips: catalog rows that appear on at least one trip in results.
 * Falls back to full catalog while results are empty/loading so chips still show.
 */
export function amenityOptionsFor(catalog: AmenityCatalogItem[], trips: OnlineTrip[]) {
  if (catalog.length === 0) return [];
  const present = new Set<string>(trips.flatMap((trip) => trip.amenities));
  if (present.size === 0) return catalog;
  return catalog.filter((item) => present.has(item.code));
}

export function priceCeilingFor(trips: OnlineTrip[]) {
  return Math.max(25000, ...trips.map((trip) => Math.ceil(trip.priceMinor / 1000) * 1000));
}

export function flexibleDaysAround(day: string, minDay: string) {
  return [-3, -2, -1, 1, 2, 3]
    .map((offset) => addDaysISO(day, offset))
    .filter((candidate) => candidate >= minDay);
}

export const STRIP_LENGTH = 7;

/** Keeps a strip of days inside [minDay, maxDay]. */
export function clampStripStart(start: string, minDay: string, maxDay: string) {
  const lastStart = addDaysISO(maxDay, -(STRIP_LENGTH - 1));
  const bounded = start > lastStart ? lastStart : start;
  return bounded < minDay ? minDay : bounded;
}

/** First day of a strip that shows `day` near its middle. */
export function stripStartAround(day: string, minDay: string, maxDay: string) {
  return clampStripStart(addDaysISO(day, -Math.floor(STRIP_LENGTH / 2)), minDay, maxDay);
}

export function stripDaysFrom(start: string) {
  return Array.from({ length: STRIP_LENGTH }, (_, index) => addDaysISO(start, index));
}

/** Merges several days of results and remembers which day each trip came from. */
export function mergeTripDays(days: Array<{ day: string; trips: OnlineTrip[] }>) {
  const tripDay = new Map<string, string>();
  const trips: OnlineTrip[] = [];
  for (const entry of days) {
    for (const trip of entry.trips) {
      if (tripDay.has(trip.id)) continue;
      tripDay.set(trip.id, entry.day);
      trips.push(trip);
    }
  }
  return { trips, tripDay };
}
