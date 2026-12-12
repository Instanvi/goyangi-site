"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clock, Bus } from "@phosphor-icons/react";
import { getExploreDestinations } from "@/lib/api/trips";
import {
  DIRECTORY_QUERY_GC_MS,
  DIRECTORY_QUERY_STALE_MS,
} from "@/lib/cache/query-defaults";
import type { City } from "@/lib/types";
import { cn, formatDuration, formatXAF, getTodayISO } from "@/lib/utils";

interface ExploreDestinationsProps {
  cities: City[];
}

export function ExploreDestinations({ cities }: ExploreDestinationsProps) {
  const t = useTranslations("home");
  const locale = useLocale();
  const defaultCityId = cities[0]?.id || "";
  const [fromCityId, setFromCityId] = useState(defaultCityId);
  const fromCity =
    cities.find((c) => c.id === fromCityId) ?? cities[0] ?? null;

  const { data: destinations = [], isLoading } = useQuery({
    queryKey: ["explore-destinations", fromCityId],
    queryFn: () => getExploreDestinations(fromCityId),
    enabled: Boolean(fromCityId),
    staleTime: DIRECTORY_QUERY_STALE_MS,
    gcTime: DIRECTORY_QUERY_GC_MS,
  });

  const today = getTodayISO();

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {t("exploreTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("exploreSubtitle")}
          </p>
        </div>

        {/* Departure City Pills */}
        {cities.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("departingFrom")}:
            </span>
            {cities.slice(0, 4).map((city) => {
              const active = fromCityId === city.id;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => setFromCityId(city.id)}
                  className={cn(
                    "min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                    active
                      ? "bg-primary-500 text-white shadow-xs"
                      : "border border-border bg-card text-foreground hover:bg-muted"
                  )}
                >
                  {city.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Destination Cards Grid */}
      {isLoading ? (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-lg border border-border bg-card"
            />
          ))}
        </div>
      ) : destinations.length === 0 ? (
        <div className="mt-5 rounded-lg border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          No upcoming departures from {fromCity?.name ?? "this city"} yet.
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.map((dest) => (
            <Link
              key={dest.cityId}
              href={`/${locale}/search?from=${encodeURIComponent(fromCityId)}&to=${encodeURIComponent(dest.cityId)}&date=${today}&pax=1`}
              className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-xs transition-all hover:border-primary-300 hover:shadow-sm"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-heading text-base font-bold text-foreground group-hover:text-primary-600 dark:group-hover:text-primary-400">
                    {dest.cityName}
                  </span>
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {dest.region}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground">
                  {dest.durationMinutes > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} weight="regular" aria-hidden="true" />
                      {formatDuration(dest.durationMinutes, locale)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Bus size={13} weight="regular" aria-hidden="true" />
                    {dest.operatorsCount}{" "}
                    {dest.operatorsCount === 1 ? "operator" : "operators"}
                  </span>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <div className="tabular-nums text-sm font-extrabold text-primary-600 dark:text-primary-400 sm:text-base">
                  {formatXAF(dest.lowestPriceMinor, locale)}
                </div>
                <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground group-hover:text-primary-600 dark:group-hover:text-primary-400">
                  {t("viewTrips")}
                  <ArrowRight size={12} weight="bold" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
