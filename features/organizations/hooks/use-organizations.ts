"use client";

import { useQuery } from "@tanstack/react-query";
import {
  DIRECTORY_QUERY_GC_MS,
  DIRECTORY_QUERY_STALE_MS,
} from "@/lib/cache/query-defaults";
import type { Operator } from "@/lib/types";
import { getOrganization, listOrganizations } from "../api/organizations.service";

export const ORG_KEYS = {
  all: ["organizations"] as const,
  list: (q?: string) => ["organizations", "list", q ?? ""] as const,
  detail: (idOrSlug: string) => ["organizations", "detail", idOrSlug] as const,
};

/**
 * Public operator catalog via axios `coreApi` + TanStack Query
 * (`GET /api/v1/online/organizations`). Pass SSR seed when available;
 * empty seed always refetches so the Network tab shows the axios call.
 */
export function useOrganizations(options?: {
  q?: string;
  initialData?: Operator[];
}) {
  const q = options?.q;
  const initialData = options?.initialData;
  return useQuery({
    queryKey: ORG_KEYS.list(q),
    queryFn: () => listOrganizations({ q, limit: 100 }),
    initialData:
      initialData && initialData.length > 0 ? initialData : undefined,
    staleTime: DIRECTORY_QUERY_STALE_MS,
    gcTime: DIRECTORY_QUERY_GC_MS,
    refetchOnMount: initialData && initialData.length > 0 ? false : "always",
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
