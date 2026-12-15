"use client";

import { useQuery } from "@tanstack/react-query";
import {
  DIRECTORY_QUERY_GC_MS,
  DIRECTORY_QUERY_STALE_MS,
} from "@/lib/cache/query-defaults";
import type { AmenityCatalogItem } from "@/lib/types";
import { listAmenities } from "../api/amenities.service";

export const AMENITY_KEYS = {
  all: ["amenities"] as const,
  list: ["amenities", "list"] as const,
};

/**
 * Platform amenity catalog via axios `coreApi` + TanStack Query
 * (`GET /api/v1/online/amenities`).
 */
export function useAmenities(initialData?: AmenityCatalogItem[]) {
  return useQuery({
    queryKey: AMENITY_KEYS.list,
    queryFn: listAmenities,
    initialData:
      initialData && initialData.length > 0 ? initialData : undefined,
    staleTime: DIRECTORY_QUERY_STALE_MS,
    gcTime: DIRECTORY_QUERY_GC_MS,
    refetchOnMount: initialData && initialData.length > 0 ? false : "always",
  });
}
