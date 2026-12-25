"use client";

import {
  keepPreviousData,
  useQueries,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import { TRIPS_QUERY_STALE_MS } from "@/lib/cache/query-defaults";
import { addDaysISO, getTodayISO } from "@/lib/utils";
import {
  getDatePrices,
  getExploreDestinations,
  getTripById,
  searchOnlineSegments,
  searchTripsWithConnections,
} from "../api/trips.service";

export const TRIP_KEYS = {
  all: ["trips"] as const,
  segments: (fromTownId: string, toTownId: string, date: string) =>
    ["trips", "segments", fromTownId, toTownId, date] as const,
  connections: (origin: string, dest: string, date: string) =>
    ["trips", "connections", origin, dest, date] as const,
  datePrices: (origin: string, dest: string) =>
    ["trips", "datePrices", origin, dest] as const,
  detail: (tripId: string) => ["trips", "detail", tripId] as const,
  explore: (fromCityId: string) => ["trips", "explore", fromCityId] as const,
};

export function prefetchSegmentSearch(
  queryClient: QueryClient,
  fromTownId: string,
  toTownId: string,
  date: string,
) {
  if (!fromTownId || !toTownId || !date) return;
  return queryClient.prefetchQuery({
    queryKey: TRIP_KEYS.segments(fromTownId, toTownId, date),
    queryFn: () => searchOnlineSegments({ fromTownId, toTownId, date }),
    staleTime: TRIPS_QUERY_STALE_MS,
  });
}

export function prefetchTripDetail(queryClient: QueryClient, tripId: string) {
  if (!tripId) return;
  return queryClient.prefetchQuery({
    queryKey: TRIP_KEYS.detail(tripId),
    queryFn: () => getTripById(tripId),
    staleTime: TRIPS_QUERY_STALE_MS,
  });
}

/** Warm ±1 day segment searches after the current day loads. */
export function usePrefetchAdjacentSearchDays(
  fromTownId: string,
  toTownId: string,
  date: string,
  enabled = true,
) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled || !fromTownId || !toTownId || !date) return;
    const prev = addDaysISO(date, -1);
    const next = addDaysISO(date, 1);
    void prefetchSegmentSearch(queryClient, fromTownId, toTownId, next);
    if (prev >= getTodayISO()) {
      void prefetchSegmentSearch(queryClient, fromTownId, toTownId, prev);
    }
  }, [queryClient, fromTownId, toTownId, date, enabled]);
}

export function useSegmentSearch(
  fromTownId: string,
  toTownId: string,
  date: string,
  enabled = true
) {
  return useQuery({
    queryKey: TRIP_KEYS.segments(fromTownId, toTownId, date),
    queryFn: () => searchOnlineSegments({ fromTownId, toTownId, date }),
    enabled: enabled && Boolean(fromTownId && toTownId && date),
    staleTime: TRIPS_QUERY_STALE_MS,
    placeholderData: keepPreviousData,
  });
}

/** One segment search per day, for "flexible dates" results. */
export function useMultiDaySegmentSearch(
  fromTownId: string,
  toTownId: string,
  days: string[],
  enabled = true
) {
  return useQueries({
    queries: days.map((day) => ({
      queryKey: TRIP_KEYS.segments(fromTownId, toTownId, day),
      queryFn: () =>
        searchOnlineSegments({ fromTownId, toTownId, date: day }),
      enabled: enabled && Boolean(fromTownId && toTownId && day),
      staleTime: TRIPS_QUERY_STALE_MS,
    })),
    combine: (results) => ({
      days: results.map((result, index) => ({
        day: days[index],
        trips: result.data ?? [],
      })),
      isLoading: results.some((result) => result.isLoading),
      isFetching: results.some((result) => result.isFetching),
    }),
  });
}

export function useTripConnections(
  originCity: string,
  destinationCity: string,
  date: string,
  enabled = true
) {
  return useQuery({
    queryKey: TRIP_KEYS.connections(originCity, destinationCity, date),
    queryFn: () =>
      searchTripsWithConnections({
        originCity,
        destinationCity,
        dateFrom: date,
        includeConnections: "always",
      }),
    enabled: enabled && Boolean(originCity && destinationCity && date),
    staleTime: TRIPS_QUERY_STALE_MS,
    placeholderData: keepPreviousData,
  });
}

export function useDatePrices(originCity: string, destinationCity: string) {
  return useQuery({
    queryKey: TRIP_KEYS.datePrices(originCity, destinationCity),
    queryFn: () => getDatePrices(originCity, destinationCity),
    enabled: Boolean(originCity && destinationCity),
    staleTime: TRIPS_QUERY_STALE_MS,
    placeholderData: keepPreviousData,
  });
}

export function useTripDetail(tripId: string | null) {
  return useQuery({
    queryKey: TRIP_KEYS.detail(tripId ?? ""),
    queryFn: () => getTripById(tripId!),
    enabled: Boolean(tripId),
    staleTime: TRIPS_QUERY_STALE_MS,
  });
}

export function useExploreDestinations(fromCityId: string) {
  return useQuery({
    queryKey: TRIP_KEYS.explore(fromCityId),
    queryFn: () => getExploreDestinations(fromCityId),
    enabled: Boolean(fromCityId),
    staleTime: TRIPS_QUERY_STALE_MS,
  });
}
