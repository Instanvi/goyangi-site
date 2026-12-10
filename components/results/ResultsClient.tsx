"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { parseAsInteger, parseAsString, useQueryState } from "nuqs";
import { Drawer } from "vaul";
import {
  Funnel,
  ArrowCounterClockwise,
  WarningCircle,
  Bus,
} from "@phosphor-icons/react";
import { getDatePrices, searchTrips } from "@/lib/api/trips";
import { SearchCard } from "@/components/search/SearchCard";
import { TripCard } from "@/components/results/TripCard";
import { useBookingStore } from "@/store/booking";
import type {
  Amenity,
  BusClass,
  City,
  DeparturePeriod,
  Operator,
  SortOption,
  Trip,
} from "@/lib/types";
import {
  addDaysISO,
  cn,
  formatDate,
  formatDuration,
  formatXAF,
  getTodayISO,
} from "@/lib/utils";

interface ResultsClientProps {
  cities: City[];
  operators: Operator[];
}

export function ResultsClient({ cities, operators }: ResultsClientProps) {
  const t = useTranslations("search");
  const locale = useLocale();
  const router = useRouter();
  const setSelectedTrip = useBookingStore((s) => s.setSelectedTrip);

  const [from, setFrom] = useQueryState("from", parseAsString.withDefault("douala"));
  const [to, setTo] = useQueryState("to", parseAsString.withDefault("yaounde"));
  const [date, setDate] = useQueryState(
    "date",
    parseAsString.withDefault(getTodayISO())
  );
  const [pax, setPax] = useQueryState("pax", parseAsInteger.withDefault(1));
  const [sort, setSort] = useQueryState("sort", parseAsString.withDefault("best"));

  // Local instant filters
  const [selectedPeriods, setSelectedPeriods] = useState<DeparturePeriod[]>([]);
  const [selectedClasses, setSelectedClasses] = useState<BusClass[]>([]);
  const [selectedOperators, setSelectedOperators] = useState<string[]>([]);
  const [selectedAmenities, setSelectedAmenities] = useState<Amenity[]>([]);
  const [maxPrice, setMaxPrice] = useState<number>(25000);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const {
    data: trips = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["trips", from, to, date, pax],
    queryFn: () => searchTrips({ from, to, date, pax }),
  });

  const { data: datePrices = [] } = useQuery({
    queryKey: ["datePrices", from, to, date],
    queryFn: () => getDatePrices(from, to, date),
  });

  const toggleItem = <T,>(list: T[], item: T, setter: (v: T[]) => void) => {
    setter(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const resetFilters = () => {
    setSelectedPeriods([]);
    setSelectedClasses([]);
    setSelectedOperators([]);
    setSelectedAmenities([]);
    setMaxPrice(25000);
  };

  const activeFilterCount =
    selectedPeriods.length +
    selectedClasses.length +
    selectedOperators.length +
    selectedAmenities.length +
    (maxPrice < 25000 ? 1 : 0);

  const filteredTrips = useMemo(() => {
    return trips.filter((trip) => {
      const hour = Number(trip.departureTime.split(":")[0]);
      if (selectedPeriods.length > 0) {
        const period: DeparturePeriod =
          hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
        if (!selectedPeriods.includes(period)) return false;
      }
      if (selectedClasses.length > 0 && !selectedClasses.includes(trip.busClass)) {
        return false;
      }
      if (
        selectedOperators.length > 0 &&
        !selectedOperators.includes(trip.operatorId)
      ) {
        return false;
      }
      if (
        selectedAmenities.length > 0 &&
        !selectedAmenities.every((a) => trip.amenities.includes(a))
      ) {
        return false;
      }
      if (trip.priceXAF > maxPrice) return false;
      return true;
    });
  }, [
    trips,
    selectedPeriods,
    selectedClasses,
    selectedOperators,
    selectedAmenities,
    maxPrice,
  ]);

  const sortedTrips = useMemo(() => {
    const copy = [...filteredTrips];
    if (sort === "cheapest") {
      copy.sort((a, b) => a.priceXAF - b.priceXAF);
    } else if (sort === "fastest") {
      copy.sort((a, b) => a.durationMinutes - b.durationMinutes);
    } else if (sort === "earliest") {
      copy.sort((a, b) => a.departureTime.localeCompare(b.departureTime));
    } else {
      // Best: balanced score of price, duration, and rating
      copy.sort(
        (a, b) =>
          a.priceXAF / 1000 +
          a.durationMinutes / 60 -
          a.operator.rating -
          (b.priceXAF / 1000 + b.durationMinutes / 60 - b.operator.rating)
      );
    }
    return copy;
  }, [filteredTrips, sort]);

  const cheapestPrice = useMemo(
    () =>
      filteredTrips.reduce(
        (min, t) => Math.min(min, t.priceXAF),
        filteredTrips[0]?.priceXAF ?? 0
      ),
    [filteredTrips]
  );

  const fastestDuration = useMemo(
    () =>
      filteredTrips.reduce(
        (min, t) => Math.min(min, t.durationMinutes),
        filteredTrips[0]?.durationMinutes ?? 0
      ),
    [filteredTrips]
  );

  const sortSummary = useMemo(() => {
    const byCheapest = [...filteredTrips].sort((a, b) => a.priceXAF - b.priceXAF)[0];
    const byFastest = [...filteredTrips].sort(
      (a, b) => a.durationMinutes - b.durationMinutes
    )[0];
    const byEarliest = [...filteredTrips].sort((a, b) =>
      a.departureTime.localeCompare(b.departureTime)
    )[0];
    const byBest = sortedTrips[0];
    return {
      best: byBest,
      cheapest: byCheapest,
      fastest: byFastest,
      earliest: byEarliest,
    };
  }, [filteredTrips, sortedTrips]);

  const handleSelectTrip = (trip: Trip) => {
    setSelectedTrip(trip, pax);
    router.push(`/${locale}/booking/${trip.id}/seats?pax=${pax}`);
  };

  const filterPanel = (
    <div className="space-y-6">
      {/* Departure Time */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
          {t("departureTime")}
        </h3>
        <div className="mt-2.5 space-y-2">
          {(["morning", "afternoon", "evening"] as DeparturePeriod[]).map((p) => (
            <label
              key={p}
              className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm text-foreground"
            >
              <input
                type="checkbox"
                checked={selectedPeriods.includes(p)}
                onChange={() => toggleItem(selectedPeriods, p, setSelectedPeriods)}
                className="h-4 w-4 rounded accent-primary-500"
              />
              <span>{t(p)}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Bus Class */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
          {t("busClass")}
        </h3>
        <div className="mt-2.5 flex gap-2">
          {(["VIP", "Standard"] as BusClass[]).map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => toggleItem(selectedClasses, cls, setSelectedClasses)}
              className={cn(
                "min-h-[40px] flex-1 rounded-xl border text-sm font-semibold transition-colors",
                selectedClasses.includes(cls)
                  ? "border-primary-500 bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-300"
                  : "border-border bg-background text-foreground hover:bg-muted"
              )}
            >
              {cls}
            </button>
          ))}
        </div>
      </div>

      {/* Max Price */}
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {t("maxPrice")}
          </h3>
          <span className="tabular-nums text-xs font-bold text-primary-600 dark:text-primary-400">
            {formatXAF(maxPrice, locale)}
          </span>
        </div>
        <input
          type="range"
          min={2000}
          max={25000}
          step={500}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="mt-3 w-full accent-primary-500"
        />
      </div>

      {/* Operators */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
          {t("operator")}
        </h3>
        <div className="mt-2.5 space-y-2">
          {operators.map((op) => (
            <label
              key={op.id}
              className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm text-foreground"
            >
              <input
                type="checkbox"
                checked={selectedOperators.includes(op.id)}
                onChange={() => toggleItem(selectedOperators, op.id, setSelectedOperators)}
                className="h-4 w-4 rounded accent-primary-500"
              />
              <span>{op.name}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Amenities */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
          {t("amenities")}
        </h3>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {(["ac", "wifi", "usb", "toilet", "reclining"] as Amenity[]).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => toggleItem(selectedAmenities, a, setSelectedAmenities)}
              className={cn(
                "min-h-[36px] rounded-lg border px-3 text-xs font-semibold uppercase transition-colors",
                selectedAmenities.includes(a)
                  ? "border-primary-500 bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-300"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              {a}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const lowestDatePrice = datePrices.reduce(
    (min, d) => Math.min(min, d.lowestPriceXAF),
    datePrices[0]?.lowestPriceXAF ?? 0
  );

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-4 sm:px-6 lg:px-8">
      {/* Pinned Editable Search Bar */}
      <SearchCard
        cities={cities}
        initialFrom={from}
        initialTo={to}
        initialDate={date}
        initialPax={pax}
        variant="compact"
        onSearchSubmit={(params) => {
          setFrom(params.from);
          setTo(params.to);
          setDate(params.date);
          setPax(params.pax);
        }}
      />

      {/* Price-by-Date Strip */}
      {datePrices.length > 0 && (
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
          {datePrices.map((dp) => {
            const isSelected = dp.date === date;
            const isCheapestDay = dp.lowestPriceXAF === lowestDatePrice;
            return (
              <button
                key={dp.date}
                type="button"
                onClick={() => setDate(dp.date)}
                className={cn(
                  "flex min-h-[60px] min-w-[112px] shrink-0 flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition-colors",
                  isSelected
                    ? "border-primary-500 bg-primary-500 text-white shadow-xs"
                    : "border-border bg-card text-foreground hover:border-primary-300"
                )}
              >
                <span
                  className={cn(
                    "text-xs font-medium",
                    isSelected ? "text-primary-100" : "text-muted-foreground"
                  )}
                >
                  {formatDate(dp.date, locale, { weekday: "short", day: "numeric", month: "short" })}
                </span>
                <span
                  className={cn(
                    "tabular-nums mt-0.5 text-xs font-bold",
                    isSelected
                      ? "text-white"
                      : isCheapestDay
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-foreground"
                  )}
                >
                  {formatXAF(dp.lowestPriceXAF, locale)}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Content Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block">
          <div className="sticky top-20 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-foreground">
                {t("filters")}
              </h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-primary-600 hover:underline dark:text-primary-400"
                >
                  {t("clearFilters")}
                </button>
              )}
            </div>
            {filterPanel}
          </div>
        </aside>

        {/* Results Column */}
        <div>
          {/* Mobile Filter Trigger + Count */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <p aria-live="polite" className="text-sm font-semibold text-foreground">
              {isLoading ? "Searching buses..." : t("resultsCount", { count: sortedTrips.length })}
            </p>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground lg:hidden"
            >
              <Funnel size={16} weight="bold" />
              <span>{t("filters")}</span>
              {activeFilterCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-500 text-xs text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Sort Tabs (Google Flights style) */}
          <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                { id: "best", label: t("sortBest"), trip: sortSummary.best },
                { id: "cheapest", label: t("sortCheapest"), trip: sortSummary.cheapest },
                { id: "fastest", label: t("sortFastest"), trip: sortSummary.fastest },
                { id: "earliest", label: t("sortEarliest"), trip: sortSummary.earliest },
              ] as { id: SortOption; label: string; trip?: Trip }[]
            ).map((tab) => {
              const active = sort === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSort(tab.id)}
                  className={cn(
                    "flex min-h-[60px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-colors",
                    active
                      ? "border-primary-500 bg-primary-50 dark:bg-primary-950/50"
                      : "border-border bg-card hover:bg-muted/60"
                  )}
                >
                  <span
                    className={cn(
                      "text-xs font-bold",
                      active ? "text-primary-600 dark:text-primary-300" : "text-foreground"
                    )}
                  >
                    {tab.label}
                  </span>
                  {tab.trip && (
                    <span className="tabular-nums mt-0.5 text-[11px] text-muted-foreground">
                      {formatXAF(tab.trip.priceXAF, locale)} ·{" "}
                      {formatDuration(tab.trip.durationMinutes, locale)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Loading Skeletons */}
          {isLoading && (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-44 animate-pulse rounded-2xl border border-border bg-muted/60"
                />
              ))}
            </div>
          )}

          {/* Error State */}
          {isError && (
            <div className="flex flex-col items-center rounded-2xl border border-border bg-card p-10 text-center">
              <WarningCircle size={40} className="text-red-500" />
              <h3 className="mt-3 font-heading text-lg font-bold text-foreground">
                {t("errorTitle")}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{t("errorSubtitle")}</p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white"
              >
                <ArrowCounterClockwise size={16} />
                {t("retry")}
              </button>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !isError && sortedTrips.length === 0 && (
            <div className="flex flex-col items-center rounded-2xl border border-border bg-card p-10 text-center">
              <Bus size={40} className="text-muted-foreground" />
              <h3 className="mt-3 font-heading text-lg font-bold text-foreground">
                {t("emptyTitle")}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{t("emptySubtitle")}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="min-h-[44px] rounded-xl border border-border px-4 text-sm font-semibold text-foreground hover:bg-muted"
                  >
                    {t("clearFilters")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDate(addDaysISO(date, 1))}
                  className="min-h-[44px] rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white hover:bg-primary-600"
                >
                  {t("tryTomorrow", { price: formatXAF(5000, locale) })}
                </button>
              </div>
            </div>
          )}

          {/* Trip Cards */}
          {!isLoading && !isError && sortedTrips.length > 0 && (
            <div className="space-y-4">
              {sortedTrips.map((trip) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  isCheapest={trip.priceXAF === cheapestPrice}
                  isFastest={trip.durationMinutes === fastestDuration}
                  onSelect={handleSelectTrip}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Vaul Filter Bottom Sheet */}
      <Drawer.Root open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
          <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col rounded-t-2xl bg-popover shadow-2xl">
            <div className="mx-auto my-3 h-1.5 w-12 rounded-full bg-neutral-300 dark:bg-neutral-700" />
            <div className="flex items-center justify-between border-b border-border px-5 pb-3">
              <Drawer.Title className="font-heading text-base font-bold text-foreground">
                {t("filters")}
              </Drawer.Title>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-primary-600 dark:text-primary-400"
              >
                {t("clearFilters")}
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{filterPanel}</div>
            <div className="border-t border-border p-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="min-h-[48px] w-full rounded-xl bg-primary-500 text-sm font-semibold text-white"
              >
                {t("applyFilters", { count: sortedTrips.length })}
              </button>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </main>
  );
}
