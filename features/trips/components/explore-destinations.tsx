"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { getExploreDestinations } from "@/lib/api/trips";
import {
  DIRECTORY_QUERY_GC_MS,
  DIRECTORY_QUERY_STALE_MS,
} from "@/lib/cache/query-defaults";
import type { City } from "@/lib/types";
import { cn, formatXAF, getTodayISO } from "@/lib/utils";

interface ExploreDestinationsProps {
  cities: City[];
}

const CITY_IMAGE_FILES = new Set([
  "douala",
  "yaounde",
  "bafoussam",
  "kribi",
  "bamenda",
  "limbe",
  "ngaoundere",
  "garoua",
  "maroua",
  "bertoua",
]);

function destinationImageSrc(cityName: string): string {
  const ascii = cityName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  if (CITY_IMAGE_FILES.has(ascii)) {
    return `/images/destinations/${ascii}.jpg`;
  }
  return "/images/destinations/default.jpg";
}

const TILE_SPAN = [
  "sm:col-span-2 sm:row-span-2",
  "sm:col-span-1 sm:row-span-2",
  "sm:col-span-1 sm:row-span-2",
  "sm:col-span-2 sm:row-span-1",
  "sm:col-span-2 sm:row-span-1",
  "sm:col-span-1 sm:row-span-1",
] as const;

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
  const tiles = destinations.slice(0, 6);

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-heading text-xl font-medium tracking-tight text-foreground sm:text-2xl">
            {t("exploreTitle")}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
            {t("exploreSubtitle")}
          </p>
        </div>

        {cities.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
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
                    "min-h-[36px] border-b-2 px-1 pb-1 text-sm font-medium transition-colors",
                    active
                      ? "border-primary-500 text-foreground"
                      : "border-transparent text-neutral-600 hover:text-foreground dark:text-neutral-400"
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
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-4 sm:grid-rows-2 sm:gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "min-h-[160px] animate-pulse bg-muted/50",
                TILE_SPAN[i] ?? "sm:col-span-1"
              )}
            />
          ))}
        </div>
      ) : tiles.length === 0 ? (
        <p className="mt-8 text-sm text-neutral-600 dark:text-neutral-400">
          No upcoming departures from {fromCity?.name ?? "this city"} yet.
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-3 sm:auto-rows-[160px] sm:grid-cols-4 sm:gap-4">
          {tiles.map((dest, index) => (
            <Link
              key={dest.cityId}
              href={`/${locale}/search?from=${encodeURIComponent(fromCityId)}&to=${encodeURIComponent(dest.cityId)}&date=${today}&pax=1`}
              className={cn(
                "group relative min-h-[180px] overflow-hidden sm:min-h-0",
                TILE_SPAN[index] ?? "sm:col-span-1 sm:row-span-1"
              )}
            >
              <Image
                src={destinationImageSrc(dest.cityName)}
                alt=""
                fill
                sizes="(max-width: 640px) 100vw, 40vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
                aria-hidden
              />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-5">
                <div className="font-heading text-lg font-medium tracking-tight sm:text-xl">
                  {dest.cityName}
                </div>
                <div className="mt-0.5 text-xs text-white/80 sm:text-sm">
                  {dest.region}
                  {dest.lowestPriceMinor > 0
                    ? ` · ${formatXAF(dest.lowestPriceMinor, locale)}`
                    : ""}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
