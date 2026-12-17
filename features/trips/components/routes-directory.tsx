"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useQueries } from "@tanstack/react-query";
import { ArrowRight, Bus, Clock, MagnifyingGlass, MapPin } from "@phosphor-icons/react";
import { getExploreDestinations } from "@/lib/api/trips";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DIRECTORY_QUERY_GC_MS,
  DIRECTORY_QUERY_STALE_MS,
} from "@/lib/cache/query-defaults";
import type { City, ExploreDestination } from "@/lib/types";
import { formatDuration, formatXAF, getTodayISO } from "@/lib/utils";

interface RoutesDirectoryProps {
  cities: City[];
  /** SSR-seeded explore rows keyed by origin city id (top corridors). */
  initialExplore?: Record<string, ExploreDestination[]>;
}

export function RoutesDirectory({
  cities,
  initialExplore = {},
}: RoutesDirectoryProps) {
  const locale = useLocale();
  const [selectedFrom, setSelectedFrom] = useState<string>("all");
  const [query, setQuery] = useState("");
  const today = getTodayISO();

  const origins = useMemo(
    () =>
      selectedFrom === "all"
        ? cities.slice(0, 5)
        : cities.filter((c) => c.id === selectedFrom),
    [cities, selectedFrom]
  );

  const exploreQueries = useQueries({
    queries: origins.map((origin) => ({
      queryKey: ["explore-destinations", origin.id],
      queryFn: () => getExploreDestinations(origin.id),
      initialData: initialExplore[origin.id],
      staleTime: DIRECTORY_QUERY_STALE_MS,
      gcTime: DIRECTORY_QUERY_GC_MS,
    })),
  });

  const isLoading = exploreQueries.some((q) => q.isLoading);

  const allRoutes = useMemo(() => {
    return origins.flatMap((origin, index) => {
      const destinations = exploreQueries[index]?.data ?? [];
      return destinations.map((dest) => ({
        id: `${origin.slug || origin.id}-${dest.cityId}`,
        fromId: origin.slug || origin.id,
        fromName: origin.name,
        fromStation: origin.stations[0],
        toId: dest.cityId,
        toName: dest.cityName,
        toRegion: dest.region,
        lowestPriceMinor: dest.lowestPriceMinor,
        durationMinutes: dest.durationMinutes,
        operatorsCount: dest.operatorsCount,
      }));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- depend on fetched data payloads
  }, [origins, ...exploreQueries.map((q) => q.dataUpdatedAt)]);

  const filteredRoutes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allRoutes;
    return allRoutes.filter(
      (r) =>
        r.fromName.toLowerCase().includes(q) ||
        r.toName.toLowerCase().includes(q) ||
        r.toRegion.toLowerCase().includes(q)
    );
  }, [allRoutes, query]);

  return (
    <div>
      {/* Controls Bar */}
      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <Select value={selectedFrom} onValueChange={setSelectedFrom}>
          <SelectTrigger className="h-10 w-full rounded-lg sm:w-56">
            <SelectValue placeholder="All cities" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All cities</SelectItem>
            {cities.slice(0, 8).map((city) => (
              <SelectItem key={city.id} value={city.id}>
                From {city.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative w-full sm:w-64">
          <MagnifyingGlass
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by city or region..."
            className="min-h-[38px] rounded-lg pl-9 text-sm"
          />
        </div>
      </div>

      {/* Routes Grid */}
      {isLoading ? (
        <div
          role="status"
          aria-busy="true"
          aria-label="Loading routes"
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-2">
                  {/* Corridor: Origin → Destination */}
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-3 w-4" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                  {/* Station pin row */}
                  <div className="flex items-center gap-1.5">
                    <Skeleton className="size-3 shrink-0 rounded-full" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                </div>
                <Skeleton className="size-8 shrink-0 rounded-lg" />
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <div className="flex items-center gap-3">
                  {/* Duration */}
                  <div className="flex items-center gap-1">
                    <Skeleton className="size-3.5 rounded-full" />
                    <Skeleton className="h-3.5 w-12" />
                  </div>
                  {/* Agencies */}
                  <div className="flex items-center gap-1">
                    <Skeleton className="size-3.5 rounded-full" />
                    <Skeleton className="h-3.5 w-16" />
                  </div>
                </div>
                {/* From price */}
                <div className="space-y-1 text-right">
                  <Skeleton className="ml-auto h-3 w-8" />
                  <Skeleton className="ml-auto h-4 w-24" />
                </div>
              </div>
            </div>
          ))}
          <span className="sr-only">Loading routes…</span>
        </div>
      ) : filteredRoutes.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No live routes found for this selection yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRoutes.map((route) => (
            <Link
              key={route.id}
              href={`/${locale}/search?from=${encodeURIComponent(route.fromId)}&to=${encodeURIComponent(route.toId)}&date=${today}&pax=1`}
              className="group flex flex-col justify-between rounded-xl border border-border bg-card p-4 shadow-xs transition-all hover:border-primary-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-heading text-base font-medium text-foreground group-hover:text-primary-600 dark:group-hover:text-primary-400">
                    {route.fromName} → {route.toName}
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin size={12} />
                    <span>{route.fromStation}</span>
                  </div>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 transition-colors group-hover:bg-primary-500 group-hover:text-white dark:bg-primary-950/60 dark:text-primary-300">
                  <ArrowRight size={15} weight="bold" />
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                <div className="flex items-center gap-3 text-muted-foreground">
                  {route.durationMinutes > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} />
                      {formatDuration(route.durationMinutes, locale)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Bus size={13} />
                    {route.operatorsCount} agencies
                  </span>
                </div>
                <span className="tabular-nums text-sm font-medium text-primary-600 dark:text-primary-400">
                  From {formatXAF(route.lowestPriceMinor, locale)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
