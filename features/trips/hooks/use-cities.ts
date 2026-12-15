"use client";

import { useQuery } from "@tanstack/react-query";
import {
  DIRECTORY_QUERY_GC_MS,
  DIRECTORY_QUERY_STALE_MS,
} from "@/lib/cache/query-defaults";
import { fetchCities } from "@/features/trips/api/trips.service";
import type { City } from "@/lib/types";

export const CITY_KEYS = {
  all: ["cities"] as const,
  list: ["cities", "list"] as const,
};

/**
 * Cameroon town directory via axios `coreApi` + TanStack Query.
 * Pass `initialData` from SSR when available; client always uses `fetchCities`
 * so the Network tab shows `GET /api/v1/towns` (not RSC `_rsc` payloads).
 */
export function useCities(initialData?: City[]) {
  return useQuery({
    queryKey: CITY_KEYS.list,
    queryFn: fetchCities,
    initialData:
      initialData && initialData.length > 0 ? initialData : undefined,
    staleTime: DIRECTORY_QUERY_STALE_MS,
    gcTime: DIRECTORY_QUERY_GC_MS,
    refetchOnMount: initialData && initialData.length > 0 ? false : "always",
  });
}
