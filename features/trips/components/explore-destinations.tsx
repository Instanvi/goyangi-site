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
    <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t("exploreTitle")}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-primary-900/65 sm:text-base dark:text-primary-100/65">
            {t("exploreSubtitle")}
          </p>
        </div>

        {cities.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-primary-900/60 dark:text-primary-100/60">
              {t("departingFrom")}
            </span>
            {cities.slice(0, 4).map((city) => {
              const active = fromCityId === city.id;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => setFromCityId(city.id)}
                  className={cn(
                    "min-h-[36px] border-b-2 px-1 pb-1 text-sm font-semibold transition-colors",
                    active
                      ? "border-primary-500 text-foreground"
                      : "border-transparent text-primary-900/55 hover:text-foreground dark:text-primary-100/55"
                  )}
                >
                  {city.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="mt-8 divide-y divide-border border-y border-border">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : destinations.length === 0 ? (
        <p className="mt-8 text-sm text-primary-900/65 dark:text-primary-100/65">
          No upcoming departures from {fromCity?.name ?? "this city"} yet.
        </p>
      ) : (
        <div className="mt-8 divide-y divide-border border-y border-border">
          {destinations.map((dest) => (
            <Link
              key={dest.cityId}
              href={`/${locale}/search?from=${encodeURIComponent(fromCityId)}&to=${encodeURIComponent(dest.cityId)}&date=${today}&pax=1`}
              className="group flex items-center justify-between gap-4 py-4 transition-colors hover:bg-muted/40 sm:py-5"
            >
              <div className="min-w-0">
                <div className="font-heading text-base font-bold text-foreground group-hover:text-primary-600 sm:text-lg dark:group-hover:text-primary-400">
                  {dest.cityName}
                  <span className="ml-2 text-xs font-medium text-primary-900/55 dark:text-primary-100/55">
                    {dest.region}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-primary-900/60 dark:text-primary-100/60">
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

              <div className="flex shrink-0 items-center gap-3">
                <span className="tabular-nums text-sm font-bold text-primary-600 dark:text-primary-400">
                  {formatXAF(dest.lowestPriceMinor, locale)}
                </span>
                <ArrowRight
                  size={16}
                  weight="bold"
                  className="text-primary-900/45 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-600 dark:text-primary-100/45"
                  aria-hidden="true"
                />
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
