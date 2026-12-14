"use client";

import { useQuery } from "@tanstack/react-query";
import {
  DIRECTORY_QUERY_GC_MS,
  DIRECTORY_QUERY_STALE_MS,
} from "@/lib/cache/query-defaults";
import { getOrganization, listOrganizations } from "../api/organizations.service";

export const ORG_KEYS = {
  all: ["organizations"] as const,
  list: (q?: string) => ["organizations", "list", q ?? ""] as const,
  detail: (idOrSlug: string) => ["organizations", "detail", idOrSlug] as const,
};

export function useOrganizations(q?: string) {
  return useQuery({
    queryKey: ORG_KEYS.list(q),
    queryFn: () => listOrganizations({ q, limit: 100 }),
    staleTime: DIRECTORY_QUERY_STALE_MS,
    gcTime: DIRECTORY_QUERY_GC_MS,
  });
}

export function useOrganization(idOrSlug: string | null) {
  return useQuery({
    queryKey: ORG_KEYS.detail(idOrSlug ?? ""),
    queryFn: () => getOrganization(idOrSlug!),
    enabled: Boolean(idOrSlug),
    staleTime: DIRECTORY_QUERY_STALE_MS,
  });
}
