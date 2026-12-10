"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Clock, Bus } from "@phosphor-icons/react";
import { getExploreFromCity } from "@/lib/mocks/cameroon-data";
import type { City } from "@/lib/types";
import { cn, formatDuration, formatXAF, getTodayISO } from "@/lib/utils";

interface ExploreDestinationsProps {
  cities: City[];
}

export function ExploreDestinations({ cities }: ExploreDestinationsProps) {
  const t = useTranslations("home");
  const locale = useLocale();
  const [fromCityId, setFromCityId] = useState("douala");

  const destinations = getExploreFromCity(fromCityId);
  const today = getTodayISO();

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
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
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            {t("departingFrom")}:
          </span>
          {cities.slice(0, 4).map((city) => (
            <button
              key={city.id}
              type="button"
              onClick={() => setFromCityId(city.id)}
              className={cn(
                "min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                fromCityId === city.id
                  ? "bg-primary-500 text-white shadow-xs"
                  : "border border-border bg-card text-foreground hover:bg-muted"
              )}
            >
              {city.name}
            </button>
          ))}
        </div>
      </div>

      {/* Destinations Grid */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {destinations.slice(0, 6).map((dest) => (
          <Link
            key={dest.cityId}
            href={`/${locale}/search?from=${fromCityId}&to=${dest.cityId}&date=${today}&pax=1`}
            className="group flex items-center justify-between rounded-lg border border-border bg-card p-3.5 transition-all hover:border-primary-300 hover:shadow-sm"
          >
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-heading text-sm font-bold text-foreground group-hover:text-primary-600 dark:group-hover:text-primary-400 sm:text-base">
                  {dest.cityName}
                </h3>
                <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {dest.region}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock size={13} />
                  {formatDuration(dest.durationMinutes, locale)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bus size={13} />
                  {dest.operatorsCount} operators
                </span>
              </div>
            </div>

            <div className="text-right">
              <div className="tabular-nums text-sm font-extrabold text-primary-600 dark:text-primary-400 sm:text-base">
                {formatXAF(dest.lowestPriceMinor, locale)}
              </div>
              <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground group-hover:text-primary-600">
                View <ArrowRight size={12} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
