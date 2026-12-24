"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { parseAsInteger, parseAsString, useQueryState } from "nuqs";
import { Drawer } from "vaul";
import {
  CaretLeft,
  CaretRight,
  Funnel,
  ArrowCounterClockwise,
  WarningCircle,
  Bus,
  LockSimple,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { findCity } from "@/lib/cities";
import { SearchCard } from "@/components/search/SearchCard";
import { TripCard } from "@/components/results/TripCard";
import { ConnectionCard } from "@/features/trips/components/connection-card";
import {
  FilterPanelSkeleton,
  ResultsListSkeleton,
} from "@/features/trips/components/trip-results-skeleton";
import { useAmenities } from "@/features/amenities/hooks/use-amenities";
import {
  amenityLabel,
} from "@/features/amenities/lib/amenity-icons";
import { useOrganizations } from "@/features/organizations/hooks/use-organizations";
import {
  prefetchSegmentSearch,
  prefetchTripDetail,
  useDatePrices,
  usePrefetchAdjacentSearchDays,
  useSegmentSearch,
  useTripConnections,
} from "@/features/trips/hooks/use-trips";
import { prefetchTripSeatMap } from "@/features/seats/hooks/use-seats";
import {
  SORT_LABEL_KEYS,
  SORT_OPTIONS,
  formatCatalogCode,
  getDepartureMinutes,
  isSortOption,
  parseTimeToMinutes,
} from "@/features/trips/constants";
import type { SaleMode } from "@/features/trips/lib/origin-bookability";
import type { TripConnection } from "@/features/trips/types";
import { useBookingStore } from "@/store/booking";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { TimeInput } from "@/components/ui/time-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  Amenity,
  AmenityCatalogItem,
  BusClass,
  City,
  OnlineTrip,
  Operator,
  SortOption,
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
  amenities?: AmenityCatalogItem[];
}

export function ResultsClient({
  cities,
  operators: initialOperators,
  amenities: initialAmenities = [],
}: ResultsClientProps) {
  const t = useTranslations("search");
  const tHome = useTranslations("home");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();
  const setSelectedTrip = useBookingStore((s) => s.setSelectedTrip);
  const setSelectedConnection = useBookingStore((s) => s.setSelectedConnection);
  const { data: operators = initialOperators } = useOrganizations({
    initialData: initialOperators,
  });
  const { data: amenityCatalog = [] } = useAmenities(initialAmenities);

  const defaultFromId = cities[0]?.id ?? "";
  const defaultToId =
    cities.find((c) => c.id !== defaultFromId)?.id ?? cities[1]?.id ?? "";

  const [from, setFrom] = useQueryState(
    "from",
    parseAsString.withDefault(defaultFromId)
  );
  const [to, setTo] = useQueryState(
    "to",
    parseAsString.withDefault(defaultToId)
  );
  const [date, setDate] = useQueryState(
    "date",
    parseAsString.withDefault(getTodayISO())
  );
  const [pax, setPax] = useQueryState("pax", parseAsInteger.withDefault(1));
  const [sort, setSort] = useQueryState("sort", parseAsString.withDefault("best"));
  const [operatorParam] = useQueryState("operator", parseAsString.withDefault(""));

  const [departAfter, setDepartAfter] = useState("");
  const [departBefore, setDepartBefore] = useState("");
  const [selectedClasses, setSelectedClasses] = useState<BusClass[]>([]);
  const [selectedOperators, setSelectedOperators] = useState<string[]>(
    operatorParam ? [operatorParam] : []
  );
  const [selectedAmenities, setSelectedAmenities] = useState<Amenity[]>([]);
  /** `null` = no limit. */
  const [priceLimit, setPriceLimit] = useState<number | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  /** Phones show a one-line search until the passenger wants to change it. */
  const [searchOpen, setSearchOpen] = useState(false);
  const dayStripRef = useRef<HTMLDivElement>(null);

  // Resolve id, slug, or legacy name params to the towns directory entry
  const fromCity =
    findCity(cities, from) ??
    cities[0] ??
    ({ id: from, slug: from, name: from } as City);
  const toCity =
    findCity(cities, to) ??
    cities[1] ??
    ({ id: to, slug: to, name: to } as City);

  const {
    data: tripsResponse,
    isLoading: isFirstLoad,
    isPlaceholderData,
    isFetching,
    isError,
    refetch,
  } = useSegmentSearch(fromCity.id, toCity.id, date);

  // Placeholder rows belong to the previous date/route: never show them as this one's.
  const isLoading = isFirstLoad || isPlaceholderData;

  usePrefetchAdjacentSearchDays(
    fromCity.id,
    toCity.id,
    date,
    Boolean(fromCity.id && toCity.id && date && !isLoading)
  );

  const trips = tripsResponse ?? [];

  /** Bus classes present on the current search results (org category codes). */
  const busClassOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const trip of trips) {
      const code = trip.busClass?.trim().toLowerCase();
      if (!code) continue;
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([value, count]) => ({ value, count, label: formatCatalogCode(value) }));
  }, [trips]);

  /**
   * Amenity chips: catalog rows that appear on at least one trip in results.
   * Falls back to full catalog while results are empty/loading so chips still show.
   */
  const amenityFilterOptions = useMemo(() => {
    if (amenityCatalog.length === 0) return [];
    const present = new Set<string>();
    for (const trip of trips) {
      for (const code of trip.amenities) present.add(code);
    }
    if (present.size === 0) return amenityCatalog;
    return amenityCatalog.filter((item) => present.has(item.code));
  }, [amenityCatalog, trips]);

  const { data: calendar, isPlaceholderData: calendarStale } = useDatePrices(
    fromCity.id,
    toCity.id
  );
  // Undefined until this route's own calendar is known.
  const datePrices = calendarStale ? undefined : calendar;

  const {
    data: connectionSearch,
    isLoading: connectionsFirstLoad,
    isPlaceholderData: connectionsStale,
  } = useTripConnections(
    fromCity.name,
    toCity.name,
    date,
    Boolean(fromCity.name && toCity.name)
  );
  const connectionsLoading = connectionsFirstLoad || connectionsStale;
  const connections = connectionsLoading
    ? []
    : (connectionSearch?.connections ?? []);

  const stripDays = useMemo(() => {
    const todayISO = getTodayISO();
    const anchoredEnd = addDaysISO(todayISO, 6);
    const start = date > anchoredEnd ? addDaysISO(date, -6) : todayISO;
    return Array.from({ length: 7 }, (_, index) => addDaysISO(start, index));
  }, [date]);

  // The strip overflows on phones: keep the chosen day in view.
  useEffect(() => {
    const strip = dayStripRef.current;
    if (!strip) return;
    const center = () => {
      const day = strip.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!day) return;
      const offset =
        day.getBoundingClientRect().left - strip.getBoundingClientRect().left;
      strip.scrollLeft += offset - (strip.clientWidth - day.clientWidth) / 2;
    };
    // Also runs once the page is shown: before that the strip has no size.
    const observer = new ResizeObserver(center);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [date]);

  const priceByDate = useMemo(() => {
    const prices = new Map<string, number>();
    for (const entry of datePrices ?? []) prices.set(entry.date, entry.lowestPriceMinor);
    return prices;
  }, [datePrices]);

  const selectDay = (next: string) => {
    void setDate(next, { scroll: false });
  };

  /** First day with a bus after the selected one, for trips closed to online sale today. */
  const nextAvailable = useMemo(() => {
    const days = [...(datePrices ?? [])].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    return days.find((d) => d.date > date);
  }, [datePrices, date]);

  const showNextDay = nextAvailable
    ? () => selectDay(nextAvailable.date)
    : undefined;

  const toggleItem = <T,>(list: T[], item: T, setter: (v: T[]) => void) => {
    setter(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const resetFilters = () => {
    setDepartAfter("");
    setDepartBefore("");
    setSelectedClasses([]);
    setSelectedOperators([]);
    setSelectedAmenities([]);
    setPriceLimit(null);
  };

  const priceCeiling = Math.max(
    25000,
    ...trips.map((trip) => Math.ceil(trip.priceMinor / 1000) * 1000)
  );
  const afterMinutes = parseTimeToMinutes(departAfter);
  const beforeMinutes = parseTimeToMinutes(departBefore);
  const hasDepartureTimeFilter =
    afterMinutes !== null || beforeMinutes !== null;

  const activeFilterCount =
    (hasDepartureTimeFilter ? 1 : 0) +
    selectedClasses.length +
    selectedOperators.length +
    selectedAmenities.length +
    (priceLimit !== null ? 1 : 0);

  const filteredTrips = useMemo(() => {
    return trips.filter((trip) => {
      if (hasDepartureTimeFilter) {
        const mins = getDepartureMinutes(trip.departureAt);
        if (mins === null) return false;
        if (afterMinutes !== null && mins < afterMinutes) return false;
        if (beforeMinutes !== null && mins > beforeMinutes) return false;
      }
      if (
        selectedClasses.length > 0 &&
        !selectedClasses.includes(trip.busClass?.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        selectedOperators.length > 0 &&
        !selectedOperators.includes(trip.organizationId) &&
        !selectedOperators.includes(trip.organizationSlug)
      ) {
        return false;
      }
      if (
        selectedAmenities.length > 0 &&
        !selectedAmenities.every((a) => trip.amenities.includes(a))
      ) {
        return false;
      }
      if (priceLimit !== null && trip.priceMinor > priceLimit) return false;
      return true;
    });
  }, [
    trips,
    hasDepartureTimeFilter,
    afterMinutes,
    beforeMinutes,
    selectedClasses,
    selectedOperators,
    selectedAmenities,
    priceLimit,
  ]);

  const sortedTrips = useMemo(() => {
    const copy = [...filteredTrips];
    if (sort === "cheapest") {
      copy.sort((a, b) => a.priceMinor - b.priceMinor);
    } else if (sort === "fastest") {
      copy.sort((a, b) => a.estimatedDurationMin - b.estimatedDurationMin);
    } else if (sort === "earliest") {
      copy.sort((a, b) => a.departureAt.localeCompare(b.departureAt));
    } else {
      copy.sort(
        (a, b) =>
          a.priceMinor / 1000 +
          a.estimatedDurationMin / 60 -
          (a.organizationRating ?? 4.5) -
          (b.priceMinor / 1000 +
            b.estimatedDurationMin / 60 -
            (b.organizationRating ?? 4.5))
      );
    }
    return copy;
  }, [filteredTrips, sort]);

  /**
   * One clear suggestion: a direct bus with enough seats, else the quickest trip
   * with a change. Shown only when the passenger has to choose between the two.
   */
  const recommendedTripId =
    connections.length > 0
      ? sortedTrips.find((trip) => trip.seatsAvailable >= pax)?.id
      : undefined;
  const recommendedConnectionKey = recommendedTripId
    ? undefined
    : connections.find((c) => c.legs.every((leg) => leg.seatsAvailable >= pax))
        ?.connectionKey;

  const cheapestPrice = useMemo(
    () =>
      filteredTrips.reduce(
        (min, trip) => Math.min(min, trip.priceMinor),
        filteredTrips[0]?.priceMinor ?? 0
      ),
    [filteredTrips]
  );

  const fastestDuration = useMemo(
    () =>
      filteredTrips.reduce(
        (min, trip) => Math.min(min, trip.estimatedDurationMin),
        filteredTrips[0]?.estimatedDurationMin ?? 0
      ),
    [filteredTrips]
  );

  const sortSummary = useMemo(() => {
    const byCheapest = [...filteredTrips].sort((a, b) => a.priceMinor - b.priceMinor)[0];
    const byFastest = [...filteredTrips].sort(
      (a, b) => a.estimatedDurationMin - b.estimatedDurationMin
    )[0];
    const byEarliest = [...filteredTrips].sort((a, b) =>
      a.departureAt.localeCompare(b.departureAt)
    )[0];
    return {
      best: sortedTrips[0],
      cheapest: byCheapest,
      fastest: byFastest,
      earliest: byEarliest,
    };
  }, [filteredTrips, sortedTrips]);

  const handleSelectTrip = (trip: OnlineTrip, mode: SaleMode) => {
    void prefetchTripDetail(queryClient, trip.id);
    void prefetchTripSeatMap(queryClient, trip.id);
    setSelectedTrip(trip, pax, mode);
    router.push(`/${locale}/booking/${trip.id}/seats?pax=${pax}`);
  };

  const handleSelectConnection = (
    connection: TripConnection,
    mode: SaleMode
  ) => {
    setSelectedConnection(connection, pax, mode);
    router.push(`/${locale}/booking/connection/seats?pax=${pax}`);
  };

  const filterHeadingClass =
    "text-sm font-medium tracking-wide text-foreground";

  const filterPanel = (
    <div className="space-y-5">
      {/* Operators */}
      <div>
        <h3 className={filterHeadingClass}>{t("operator")}</h3>
        <div className="mt-2 space-y-1.5">
          {operators.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("noOperators")}
            </p>
          ) : (
            operators.map((op) => {
              const checked =
                selectedOperators.includes(op.id) ||
                selectedOperators.includes(op.slug);
              return (
                <Label
                  key={op.id}
                  className="flex min-h-[32px] cursor-pointer items-center gap-2.5 text-sm font-normal text-muted-foreground hover:text-foreground"
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() =>
                      toggleItem(selectedOperators, op.id, setSelectedOperators)
                    }
                  />
                  <span>{op.name}</span>
                </Label>
              );
            })
          )}
        </div>
      </div>

      {/* Departure time — From/To 24h pickers (Africa/Douala via locale) */}
      <div className="border-t border-border pt-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className={filterHeadingClass}>{t("departureTime")}</h3>
          {hasDepartureTimeFilter ? (
            <button
              type="button"
              onClick={() => {
                setDepartAfter("");
                setDepartBefore("");
              }}
              className="text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
            >
              {t("clearDepartureTime")}
            </button>
          ) : null}
        </div>
        <div className="mt-2 flex gap-2">
          <TimeInput
            id="depart-after"
            label={t("departAfter")}
            value={departAfter}
            onChange={setDepartAfter}
          />
          <TimeInput
            id="depart-before"
            label={t("departBefore")}
            value={departBefore}
            onChange={setDepartBefore}
          />
        </div>
      </div>

      {/* Bus class — from org bus_category codes on search results */}
      <div className="border-t border-border pt-4">
        <h3 className={filterHeadingClass}>{t("busClass")}</h3>
        <div className="mt-2 space-y-1.5">
          {busClassOptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noBusClasses")}</p>
          ) : (
            busClassOptions.map((cls) => (
              <Label
                key={cls.value}
                className="flex min-h-[32px] cursor-pointer items-center gap-2.5 text-sm font-normal text-muted-foreground hover:text-foreground"
              >
                <Checkbox
                  checked={selectedClasses.includes(cls.value)}
                  onCheckedChange={() =>
                    toggleItem(selectedClasses, cls.value, setSelectedClasses)
                  }
                />
                <span>
                  {cls.label}
                  <span className="ml-1 tabular-nums text-sm text-muted-foreground">
                    ({cls.count})
                  </span>
                </span>
              </Label>
            ))
          )}
        </div>
      </div>

      {/* Max Price */}
      <div className="border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <h3 className={filterHeadingClass}>{t("maxPrice")}</h3>
          <span className="tabular-nums text-sm font-medium text-primary-600 dark:text-primary-400">
            {formatXAF(priceLimit ?? priceCeiling, locale)}
          </span>
        </div>
        <input
          type="range"
          min={2000}
          max={priceCeiling}
          step={500}
          value={priceLimit ?? priceCeiling}
          onChange={(e) => {
            const next = Number(e.target.value);
            // The top end means "no limit".
            setPriceLimit(next >= priceCeiling ? null : next);
          }}
          className="mt-2.5 w-full accent-primary-500"
        />
      </div>

      {/* Amenities — catalog codes present on trips in this search */}
      <div className="border-t border-border pt-4">
        <h3 className={filterHeadingClass}>{t("amenities")}</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {amenityFilterOptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noAmenities")}</p>
          ) : (
            amenityFilterOptions.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() =>
                  toggleItem(selectedAmenities, item.code, setSelectedAmenities)
                }
                className={cn(
                  "min-h-[32px] rounded-full border px-3 text-sm font-medium transition-colors",
                  selectedAmenities.includes(item.code)
                    ? "border-primary-500 bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-300"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                {amenityLabel(item, locale, item.code)}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );

  const today = getTodayISO();
  const passengersLabel =
    pax === 1
      ? tHome("passengerSingular")
      : tHome("passengerPlural", { count: pax });

  return (
    <div className="min-h-dvh bg-white dark:bg-neutral-950">
      {/* Sticky strip: full-bleed card chrome; fields stay max-w-6xl */}
      <div className="sticky top-14 z-30 w-full border-b border-border bg-background/95 shadow-sm backdrop-blur-md lg:top-[3.75rem]">
        {!searchOpen ? (
          <div className="px-4 py-2 lg:hidden">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-lg border border-border bg-card px-3 text-left shadow-xs"
            >
              <MagnifyingGlass
                size={18}
                weight="bold"
                className="shrink-0 text-primary-500"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">
                  {fromCity.name} → {toCity.name}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {formatDate(date, locale)} · {passengersLabel}
                </span>
              </span>
              <span className="shrink-0 text-sm font-medium text-primary-600 dark:text-primary-400">
                {t("editSearch")}
              </span>
            </button>
          </div>
        ) : null}
        <div className={cn("w-full pb-3 pt-3", !searchOpen && "hidden lg:block")}>
          <SearchCard
            key={`${from}-${to}-${date}-${pax}`}
            cities={cities}
            initialFrom={from}
            initialTo={to}
            initialDate={date}
            initialPax={pax}
            variant="compact"
            fullBleed
            onSearchSubmit={(params) => {
              setFrom(params.from);
              setTo(params.to);
              setDate(params.date);
              setPax(params.pax);
              setSearchOpen(false);
            }}
          />

          {/* Real Payment Logos Trust Strip */}
          <div className="mx-auto mt-3 hidden max-w-6xl flex-wrap items-center justify-center gap-3 px-4 text-sm text-muted-foreground sm:px-6 lg:flex lg:px-8">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <LockSimple size={13} weight="fill" className="text-emerald-600" />
              {t("paySecurely")}
            </span>
            <div className="flex items-center gap-3">
              <Image
                src="/images/payments/mtn.png"
                alt="MTN Mobile Money"
                width={44}
                height={20}
                className="h-5 w-auto object-contain"
              />
              <Image
                src="/images/payments/orange.png"
                alt="Orange Money"
                width={44}
                height={20}
                className="h-5 w-auto object-contain"
              />
              <Image
                src="/images/payments/visa.png"
                alt="Visa"
                width={40}
                height={20}
                className="h-4 w-auto object-contain"
              />
              <Image
                src="/images/payments/card.png"
                alt="Debit and credit cards"
                width={28}
                height={20}
                className="h-5 w-auto object-contain"
              />
            </div>
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
        {/* Route Heading & Count Pill */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-xl font-medium text-foreground sm:text-2xl">
              {fromCity.name} → {toCity.name}
            </h1>
            <p className="mt-0.5 font-date text-[13px] text-muted-foreground">
              {formatDate(date, locale, {
                weekday: "long",
                day: "numeric",
                month: "short",
              })}{" "}
              · {passengersLabel}
            </p>
          </div>

          <span
            aria-live="polite"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-xs"
          >
            {isLoading || isFetching ? (
              <Spinner size="sm" label={isLoading ? t("searching") : t("updating")} />
            ) : null}
            {isLoading
              ? t("searching")
              : isFetching
                ? t("updating")
                : t("resultsCount", { count: sortedTrips.length })}
          </span>
        </div>

        {/* Price-by-Date Strip */}
        {(() => {
          const pricedDays = stripDays
            .map((day) => priceByDate.get(day))
            .filter((price): price is number => price !== undefined);
          const minDatePrice = pricedDays.length > 0 ? Math.min(...pricedDays) : null;
          return (
            <div className="mb-6 flex items-center gap-2">
              <button
                type="button"
                disabled={date <= today}
                onClick={() => selectDay(addDaysISO(date, -1))}
                aria-label={t("previousDay")}
                className="flex h-14 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:border-primary-300 hover:text-foreground disabled:opacity-35"
              >
                <CaretLeft size={16} weight="bold" />
              </button>

              <div
                ref={dayStripRef}
                className="no-scrollbar grid flex-1 auto-cols-[minmax(124px,1fr)] grid-flow-col gap-2 overflow-x-auto py-0.5"
              >
                {stripDays.map((day) => {
                  const price = priceByDate.get(day);
                  const isSelected = day === date;
                  const isLowest = price !== undefined && price === minDatePrice;
                  const dayLabel = formatDate(day, locale, { weekday: "short" });
                  const dateNumLabel = formatDate(day, locale, {
                    day: "numeric",
                    month: "short",
                  });
                  return (
                    <motion.button
                      key={day}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => selectDay(day)}
                      onMouseEnter={() => {
                        if (day === date) return;
                        void prefetchSegmentSearch(
                          queryClient,
                          fromCity.id,
                          toCity.id,
                          day
                        );
                      }}
                      onFocus={() => {
                        if (day === date) return;
                        void prefetchSegmentSearch(
                          queryClient,
                          fromCity.id,
                          toCity.id,
                          day
                        );
                      }}
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : {
                              scale: isSelected ? 1.04 : 1,
                              y: isSelected ? -2 : 0,
                            }
                      }
                      transition={{ duration: 0.18 }}
                      className={cn(
                        "flex min-h-[58px] flex-col items-center justify-center rounded-lg border px-2.5 py-1.5 text-center font-date transition-colors",
                        isSelected
                          ? "z-[1] border-primary-500 bg-primary-500 text-white shadow-md"
                          : "border-border bg-card text-foreground shadow-xs hover:border-primary-300 hover:bg-muted/40"
                      )}
                    >
                      <span
                        className={cn(
                          "text-[13px] font-medium",
                          isSelected ? "text-white" : "text-muted-foreground"
                        )}
                      >
                        {dayLabel}, {dateNumLabel}
                      </span>
                      <span
                        className={cn(
                          "tabular-nums mt-0.5 inline-flex items-center gap-1 text-[13px] font-medium",
                          isSelected
                            ? "text-white"
                            : isLowest
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-foreground"
                        )}
                      >
                        {isLowest && !isSelected && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        )}
                        {price === undefined ? "—" : formatXAF(price, locale)}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => selectDay(addDaysISO(date, 1))}
                aria-label={t("nextDay")}
                className="flex h-14 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:border-primary-300 hover:text-foreground"
              >
                <CaretRight size={16} weight="bold" />
              </button>
            </div>
          );
        })()}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[235px_1fr]">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block">
            <div className="sticky top-20 rounded-xl border border-border bg-card p-4 shadow-xs">
              <div className="mb-3 flex items-start justify-between border-b border-border pb-3">
                <h2 className="font-heading text-sm font-medium text-foreground">
                  {t("filters")}
                </h2>
                {activeFilterCount > 0 && !isLoading && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
                  >
                    {t("clearFilters")}
                  </button>
                )}
              </div>
              {isFirstLoad ? <FilterPanelSkeleton /> : filterPanel}
            </div>
          </aside>

          {/* Results Column — white well */}
          <div className="rounded-[5px] bg-white p-3 sm:p-4 dark:bg-card">
            {/* Mobile Filter Trigger */}
            <div className="mb-3 flex items-center justify-between lg:hidden">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-xs"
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

            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {isLoading ? (
                <Skeleton className="h-11 w-full rounded-lg sm:w-56" />
              ) : (
                <Select
                  value={sort}
                  onValueChange={(value) => {
                    if (isSortOption(value)) void setSort(value);
                  }}
                >
                  <SelectTrigger className="h-11 w-full rounded-lg bg-card sm:w-56">
                    <SelectValue placeholder={t("sortBest")} />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((option) => (
                      <SelectItem key={option} value={option}>
                        {t(SORT_LABEL_KEYS[option])}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <div className="hidden flex-wrap gap-2 text-sm text-muted-foreground sm:flex">
                {sort === "cheapest" && sortSummary.cheapest && (
                  <span>
                    {formatXAF(sortSummary.cheapest.priceMinor, locale)}
                  </span>
                )}
                {sort === "fastest" && sortSummary.fastest && (
                  <span>
                    {formatDuration(
                      sortSummary.fastest.estimatedDurationMin,
                      locale
                    )}
                  </span>
                )}
              </div>
            </div>

            {/* Search loading — detailed card skeletons */}
            {(isLoading ||
              (!isError && sortedTrips.length === 0 && connectionsLoading)) && (
              <ResultsListSkeleton />
            )}

            {/* Error State */}
            {isError && (
              <div className="flex flex-col items-center rounded-xl border border-border bg-card p-10 text-center shadow-sm">
                <WarningCircle size={36} className="text-red-500" />
                <h3 className="mt-3 font-heading text-base font-medium text-foreground">
                  {t("errorTitle")}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">{t("errorSubtitle")}</p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-primary-500 px-5 text-sm font-medium text-white"
                >
                  <ArrowCounterClockwise size={16} />
                  {t("retry")}
                </button>
              </div>
            )}

            {/* Empty State */}
            {!isLoading &&
              !isError &&
              !connectionsLoading &&
              sortedTrips.length === 0 &&
              connections.length === 0 && (
              <div className="flex flex-col items-center rounded-xl border border-border bg-card p-10 text-center shadow-sm">
                <Bus size={36} className="text-muted-foreground" />
                <h3 className="mt-3 font-heading text-base font-medium text-foreground">
                  {trips.length > 0
                    ? t("emptyTitle")
                    : date === today
                      ? t("emptyTodayTitle")
                      : t("emptyDayTitle")}
                </h3>
                {trips.length > 0 ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("emptySubtitle")}
                  </p>
                ) : null}
                {nextAvailable && trips.length === 0 ? (
                  <button
                    type="button"
                    onClick={showNextDay}
                    className="mt-5 min-h-[44px] rounded-lg bg-primary-500 px-5 text-sm font-medium text-white hover:bg-primary-600"
                  >
                    {t("seeNextDay")} ·{" "}
                    {formatDate(nextAvailable.date, locale)}
                  </button>
                ) : null}
                {activeFilterCount > 0 && trips.length > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 min-h-[42px] rounded-lg border border-border px-4 text-sm font-medium text-foreground hover:bg-muted"
                  >
                    {t("clearFilters")}
                  </button>
                )}
              </div>
            )}

            {/* The options that fit the passengers come first. */}
            <div className="flex flex-col gap-6">
            {/* Trip Cards */}
            {!isLoading && !isError && sortedTrips.length > 0 && (
              <div
                className={cn(
                  "space-y-3.5",
                  recommendedConnectionKey && "order-2"
                )}
              >
                {connections.length > 0 ? (
                  <h2 className="text-sm font-medium text-foreground">
                    {t("directTripsTitle")}
                  </h2>
                ) : null}
                {sortedTrips.map((trip, index) => (
                  <motion.div
                    key={trip.id}
                    initial={
                      prefersReducedMotion
                        ? false
                        : { opacity: 0, y: 12 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: prefersReducedMotion
                        ? 0
                        : Math.min(index * 0.04, 0.28),
                    }}
                  >
                    <TripCard
                      trip={trip}
                      pax={pax}
                      isRecommended={trip.id === recommendedTripId}
                      isCheapest={
                        sortedTrips.length > 1 &&
                        trip.priceMinor === cheapestPrice
                      }
                      isFastest={
                        sortedTrips.length > 1 &&
                        trip.estimatedDurationMin === fastestDuration
                      }
                      onSelect={handleSelectTrip}
                      onNextDay={showNextDay}
                    />
                  </motion.div>
                ))}
              </div>
            )}

            {!isLoading && !isError && connections.length > 0 && (
              <div className="space-y-3.5">
                <div>
                  <h2 className="text-sm font-medium text-foreground">
                    {t("connectionsTitle")}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {t("connectionsSubtitle")}
                  </p>
                </div>
                {connections.map((connection, index) => (
                  <motion.div
                    key={connection.connectionKey}
                    initial={
                      prefersReducedMotion
                        ? false
                        : { opacity: 0, y: 12 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: prefersReducedMotion
                        ? 0
                        : Math.min(index * 0.04, 0.28),
                    }}
                  >
                    <ConnectionCard
                      connection={connection}
                      pax={pax}
                      isRecommended={
                        connection.connectionKey === recommendedConnectionKey
                      }
                      onSelect={handleSelectConnection}
                      onNextDay={showNextDay}
                    />
                  </motion.div>
                ))}
              </div>
            )}
            </div>
          </div>
        </div>

        {/* Mobile Vaul Filter Bottom Sheet */}
        <Drawer.Root open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
            <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col rounded-t-xl bg-popover shadow-2xl">
              <div className="mx-auto my-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" />
              <div className="flex items-center justify-between border-b border-border px-5 pb-3">
                <Drawer.Title className="font-heading text-sm font-medium text-foreground">
                  {t("filters")}
                </Drawer.Title>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-sm font-medium text-primary-600 dark:text-primary-400"
                >
                  {t("clearFilters")}
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-4">
                {isFirstLoad ? <FilterPanelSkeleton /> : filterPanel}
              </div>
              <div className="border-t border-border p-4">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="min-h-[46px] w-full rounded-lg bg-primary-500 text-sm font-medium text-white"
                >
                  {t("applyFilters", { count: sortedTrips.length })}
                </button>
              </div>
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      </main>
    </div>
  );
}
