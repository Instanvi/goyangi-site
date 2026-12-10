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
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t("exploreTitle")}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
            {t("exploreSubtitle")}
          </p>
        </div>

        {/* Departure City Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {t("departingFrom")}:
          </span>
          {cities.slice(0, 4).map((city) => (
            <button
              key={city.id}
              type="button"
              onClick={() => setFromCityId(city.id)}
              className={cn(
                "min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm",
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
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {destinations.slice(0, 6).map((dest) => (
          <Link
            key={dest.cityId}
            href={`/${locale}/search?from=${fromCityId}&to=${dest.cityId}&date=${today}&pax=1`}
            className="group flex items-center justify-between rounded-2xl border border-border bg-card p-4 transition-all hover:border-primary-300 hover:shadow-md"
          >
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-heading text-base font-bold text-foreground group-hover:text-primary-600 dark:group-hover:text-primary-400">
                  {dest.cityName}
                </h3>
                <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {dest.region}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock size={14} />
                  {formatDuration(dest.durationMinutes, locale)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bus size={14} />
                  {dest.operatorsCount} operators
                </span>
              </div>
            </div>

            <div className="text-right">
              <div className="tabular-nums text-base font-extrabold text-primary-600 dark:text-primary-400">
                {formatXAF(dest.lowestPriceXAF, locale)}
              </div>
              <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground group-hover:text-primary-600">
                View <ArrowRight size={12} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
