"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { TRIPS_QUERY_STALE_MS } from "@/lib/cache/query-defaults";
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
