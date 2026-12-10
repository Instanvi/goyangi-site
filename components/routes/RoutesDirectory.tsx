"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { ArrowRight, Bus, Clock, MagnifyingGlass, MapPin } from "@phosphor-icons/react";
import { getExploreFromCity } from "@/lib/mocks/cameroon-data";
import type { City } from "@/lib/types";
import { cn, formatDuration, formatXAF, getTodayISO } from "@/lib/utils";

interface RoutesDirectoryProps {
  cities: City[];
}

export function RoutesDirectory({ cities }: RoutesDirectoryProps) {
  const locale = useLocale();
  const [selectedFrom, setSelectedFrom] = useState<string>("all");
  const [query, setQuery] = useState("");
  const today = getTodayISO();

  const allRoutes = useMemo(() => {
    const origins =
      selectedFrom === "all"
        ? cities.slice(0, 5)
        : cities.filter((c) => c.id === selectedFrom);

    return origins.flatMap((origin) =>
      getExploreFromCity(origin.id).map((dest) => ({
        id: `${origin.id}-${dest.cityId}`,
        fromId: origin.id,
        fromName: origin.name,
        fromStation: origin.stations[0],
        toId: dest.cityId,
        toName: dest.cityName,
        toRegion: dest.region,
        lowestPriceMinor: dest.lowestPriceMinor,
        durationMinutes: dest.durationMinutes,
        operatorsCount: dest.operatorsCount,
      }))
    );
  }, [cities, selectedFrom]);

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
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedFrom("all")}
            className={cn(
              "min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors",
              selectedFrom === "all"
                ? "bg-primary-500 text-white"
                : "border border-border bg-background text-foreground hover:bg-muted"
            )}
          >
            All cities
          </button>
          {cities.slice(0, 5).map((city) => (
            <button
              key={city.id}
              type="button"
              onClick={() => setSelectedFrom(city.id)}
              className={cn(
                "min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                selectedFrom === city.id
                  ? "bg-primary-500 text-white"
                  : "border border-border bg-background text-foreground hover:bg-muted"
              )}
            >
              From {city.name}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <MagnifyingGlass
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by city or region..."
            className="min-h-[38px] w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none focus:border-primary-500"
          />
        </div>
      </div>

      {/* Routes Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredRoutes.map((route) => (
          <Link
            key={route.id}
            href={`/${locale}/search?from=${route.fromId}&to=${route.toId}&date=${today}&pax=1`}
            className="group flex flex-col justify-between rounded-xl border border-border bg-card p-4 shadow-xs transition-all hover:border-primary-300 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-heading text-base font-bold text-foreground group-hover:text-primary-600 dark:group-hover:text-primary-400">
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
                <span className="inline-flex items-center gap-1">
                  <Clock size={13} />
                  {formatDuration(route.durationMinutes, locale)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bus size={13} />
                  {route.operatorsCount} agencies
                </span>
              </div>
              <span className="tabular-nums text-sm font-extrabold text-primary-600 dark:text-primary-400">
                From {formatXAF(route.lowestPriceMinor, locale)}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
