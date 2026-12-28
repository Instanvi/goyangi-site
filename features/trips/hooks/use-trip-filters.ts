"use client";

import { useCallback, useMemo, useState } from "react";
import {
  EMPTY_FILTERS,
  countActiveFilters,
  filterTrips,
  type TripFilters,
} from "@/features/trips/lib/results";
import type { OnlineTrip } from "@/lib/types";

export function useTripFilters(trips: OnlineTrip[], initialOperator: string) {
  const [filters, setFilters] = useState<TripFilters>(() => ({
    ...EMPTY_FILTERS,
    operators: initialOperator ? [initialOperator] : [],
  }));
  const updateFilters = useCallback(
    (patch: Partial<TripFilters>) => setFilters((current) => ({ ...current, ...patch })),
    []
  );
  const resetFilters = useCallback(() => setFilters(EMPTY_FILTERS), []);
  const filteredTrips = useMemo(() => filterTrips(trips, filters), [trips, filters]);

  return {
    filters,
    updateFilters,
    resetFilters,
    filteredTrips,
    activeFilterCount: countActiveFilters(filters),
  };
}
