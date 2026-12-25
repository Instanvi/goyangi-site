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
  ArrowRight,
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
  useMultiDaySegmentSearch,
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
  const setPendingReturn = useBookingStore((s) => s.setPendingReturn);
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
  const [returnDate, setReturnDate] = useQueryState(
    "returnDate",
    parseAsString.withDefault("")
  );
  const [tripType, setTripType] = useQueryState(
    "tripType",
    parseAsString.withDefault("one-way")
  );
  const [flex, setFlex] = useQueryState("flex", parseAsString.withDefault(""));
  const [leg, setLeg] = useQueryState("leg", parseAsString.withDefault("out"));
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

  const today = getTodayISO();
  const isRoundTrip = tripType === "round-trip" && Boolean(returnDate);
  const isReturnLeg = isRoundTrip && leg === "return";
  const isFlexible = flex === "1";

  // The return leg is the same search, reversed, on the return day.
  const legFrom = isReturnLeg ? toCity : fromCity;
  const legTo = isReturnLeg ? fromCity : toCity;
  const legDate = isReturnLeg ? returnDate : date;
  /** The return can't leave before the outbound. */
  const minLegDate = isReturnLeg && date > today ? date : today;

  const {
    data: tripsResponse,
    isLoading: isFirstLoad,
    isPlaceholderData,
    isFetching: isFetchingDay,
    isError,
    refetch,
  } = useSegmentSearch(legFrom.id, legTo.id, legDate);

  const flexDays = useMemo(() => {
    if (!isFlexible) return [];
    return [-3, -2, -1, 1, 2, 3]
      .map((offset) => addDaysISO(legDate, offset))
      .filter((day) => day >= minLegDate);
  }, [isFlexible, legDate, minLegDate]);

  const flexSearch = useMultiDaySegmentSearch(
    legFrom.id,
    legTo.id,
    flexDays,
    isFlexible
  );

  // Placeholder rows belong to the previous date/route: never show them as this one's.
  const isLoading =
    isFirstLoad || isPlaceholderData || (isFlexible && flexSearch.isLoading);
  const isFetching = isFetchingDay || (isFlexible && flexSearch.isFetching);

  usePrefetchAdjacentSearchDays(
    legFrom.id,
    legTo.id,
    legDate,
    Boolean(legFrom.id && legTo.id && legDate && !isLoading && !isFlexible)
  );

  /** Trip id → the searched day it was found on (flexible dates mix several days). */
  const { trips, tripDay } = useMemo(() => {
    const dayOf = new Map<string, string>();
    const list: OnlineTrip[] = [];
    const add = (day: string, dayTrips: OnlineTrip[]) => {
      for (const trip of dayTrips) {
        if (dayOf.has(trip.id)) continue;
        dayOf.set(trip.id, day);
        list.push(trip);
      }
    };
    add(legDate, tripsResponse ?? []);
    if (isFlexible) {
      for (const entry of flexSearch.days) add(entry.day, entry.trips);
    }
    return { trips: list, tripDay: dayOf };
  }, [tripsResponse, legDate, isFlexible, flexSearch.days]);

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
    legFrom.id,
    legTo.id
  );
  // Undefined until this route's own calendar is known.
  const datePrices = calendarStale ? undefined : calendar;

  const {
    data: connectionSearch,
    isLoading: connectionsFirstLoad,
    isPlaceholderData: connectionsStale,
  } = useTripConnections(
    legFrom.name,
    legTo.name,
    legDate,
    Boolean(legFrom.name && legTo.name)
  );
  const connectionsLoading = connectionsFirstLoad || connectionsStale;
  const connections = connectionsLoading
    ? []
    : (connectionSearch?.connections ?? []);

  const stripDays = useMemo(() => {
    const anchoredEnd = addDaysISO(minLegDate, 6);
    const start = legDate > anchoredEnd ? addDaysISO(legDate, -6) : minLegDate;
    return Array.from({ length: 7 }, (_, index) => addDaysISO(start, index));
  }, [legDate, minLegDate]);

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
  }, [legDate]);

  const priceByDate = useMemo(() => {
    const prices = new Map<string, number>();
    for (const entry of datePrices ?? []) prices.set(entry.date, entry.lowestPriceMinor);
    return prices;
  }, [datePrices]);

  const selectDay = (next: string) => {
    if (isReturnLeg) {
      void setReturnDate(next < date ? date : next, { scroll: false });
      return;
    }
    void setDate(next, { scroll: false });
    // Keep the return on or after the new departure.
    if (isRoundTrip && returnDate < next) {
      void setReturnDate(next, { scroll: false });
    }
  };

  const switchLeg = (next: "out" | "return") => {
    void setLeg(next === "out" ? null : "return", { scroll: false });
  };

  /** First day with a bus after the selected one, for trips closed to online sale today. */
  const nextAvailable = useMemo(() => {
    const days = [...(datePrices ?? [])].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    return days.find((d) => d.date > legDate);
  }, [datePrices, legDate]);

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
    if (isFlexible) {
      // Group by day (stable sort keeps the chosen order inside each day).
      copy.sort((a, b) =>
        (tripDay.get(a.id) ?? "").localeCompare(tripDay.get(b.id) ?? "")
      );
    }
    return copy;
  }, [filteredTrips, sort, isFlexible, tripDay]);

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

  /**
   * Choosing the outbound of a round trip queues the return, and choosing on the
   * return leg marks which trip will close it. A one-way choice clears it.
   */
  const rememberReturnLeg = (tripIds: string[]) => {
    if (!isRoundTrip) {
      setPendingReturn(null);
    } else if (isReturnLeg) {
      const current = useBookingStore.getState().pendingReturn;
      if (current) setPendingReturn({ ...current, returnTripIds: tripIds });
    } else {
      setPendingReturn({
        from: to,
        fromName: toCity.name,
        to: from,
        toName: fromCity.name,
        date: returnDate,
        pax,
        outboundDate: date,
        outboundTripIds: tripIds,
      });
    }
  };

  const handleSelectTrip = (trip: OnlineTrip, mode: SaleMode) => {
    void prefetchTripDetail(queryClient, trip.id);
    void prefetchTripSeatMap(queryClient, trip.id);
    setSelectedTrip(trip, pax, mode);
    rememberReturnLeg([trip.id]);
    router.push(`/${locale}/booking/${trip.id}/seats?pax=${pax}`);
  };

  const handleSelectConnection = (
    connection: TripConnection,
    mode: SaleMode
  ) => {
    setSelectedConnection(connection, pax, mode);
    rememberReturnLeg(connection.legs.map((leg) => leg.tripId));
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

  const passengersLabel =
    pax === 1
      ? tHome("passengerSingular")
      : tHome("passengerPlural", { count: pax });

  const shortDay = (day: string) =>
    formatDate(day, locale, { weekday: "short", day: "numeric", month: "short" });

  return (
    <div className="min-h-dvh bg-white dark:bg-neutral-950">
      {/* Sticky strip: full-bleed card chrome; fields stay max-w-6xl */}
      <div className="sticky top-14 z-30 w-full border-b border-border bg-background/95 shadow-sm backdrop-blur-md lg:top-[3.75rem]">
        <div className="w-full pb-3 pt-3">
          <SearchCard
            key={`${from}-${to}-${date}-${returnDate}-${tripType}-${flex}-${pax}`}
            cities={cities}
            initialFrom={from}
            initialTo={to}
            initialDate={date}
            initialReturnDate={returnDate || undefined}
            initialTripType={tripType === "round-trip" ? "round-trip" : "one-way"}
            initialFlexible={isFlexible}
            initialPax={pax}
            variant="compact"
            fullBleed
            onSearchSubmit={(params) => {
              setFrom(params.from);
              setTo(params.to);
              setDate(params.date);
              setTripType(params.tripType);
              setReturnDate(params.returnDate || null);
              setFlex(params.flexible ? "1" : null);
              setLeg(null);
              setPax(params.pax);
            }}
          />

          {/* Real Payment Logos Trust Strip */}
          <div className="mx-auto mt-3 flex max-w-6xl flex-wrap items-center justify-center gap-3 px-4 text-sm text-muted-foreground sm:px-6 lg:px-8">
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
        {isRoundTrip ? (
          <div
            role="tablist"
            aria-label={tHome("roundTrip")}
            className="mb-4 grid grid-cols-2 gap-2"
          >
            {(
              [
                { key: "out", label: t("outboundLeg"), a: fromCity, b: toCity, day: date },
                { key: "return", label: t("returnLeg"), a: toCity, b: fromCity, day: returnDate },
              ] as const
            ).map((option, index) => {
              const active = (option.key === "return") === isReturnLeg;
              return (
                <button
                  key={option.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => switchLeg(option.key)}
                  className={cn(
                    "min-h-[56px] rounded-lg border px-3 py-2 text-left transition-colors",
                    active
                      ? "border-primary-500 bg-primary-50 dark:bg-primary-950/60"
                      : "border-border bg-card hover:bg-muted/40"
                  )}
                >
                  <span
                    className={cn(
                      "block text-xs font-medium uppercase tracking-wide",
                      active
                        ? "text-primary-700 dark:text-primary-300"
                        : "text-muted-foreground"
                    )}
                  >
                    {index + 1}. {option.label}
                  </span>
                  <span className="mt-0.5 flex min-w-0 items-center gap-1 truncate text-sm font-medium text-foreground">
                    <span className="truncate">{option.a.name}</span>
                    <ArrowRight size={12} weight="bold" className="shrink-0" aria-hidden="true" />
                    <span className="truncate">{option.b.name}</span>
                  </span>
                  <span className="block font-date text-xs text-muted-foreground">
                    {shortDay(option.day)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Route Heading & Count Pill */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-xl font-medium text-foreground sm:text-2xl">
              {legFrom.name} → {legTo.name}
            </h1>
            <p className="mt-0.5 font-date text-[13px] text-muted-foreground">
              {isFlexible
                ? t("flexibleRange", {
                    from: shortDay(flexDays.find((day) => day < legDate) ?? legDate),
                    to: shortDay(addDaysISO(legDate, 3)),
                  })
                : formatDate(legDate, locale, {
                    weekday: "long",
                    day: "numeric",
                    month: "short",
                  })}{" "}
              · {passengersLabel} ·{" "}
              {isRoundTrip ? tHome("roundTrip") : tHome("oneWay")}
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
                disabled={legDate <= minLegDate}
                onClick={() => selectDay(addDaysISO(legDate, -1))}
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
                  const isSelected = day === legDate;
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
                        if (day === legDate) return;
                        void prefetchSegmentSearch(
                          queryClient,
                          legFrom.id,
                          legTo.id,
                          day
                        );
                      }}
                      onFocus={() => {
                        if (day === legDate) return;
                        void prefetchSegmentSearch(
                          queryClient,
                          legFrom.id,
                          legTo.id,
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
                onClick={() => selectDay(addDaysISO(legDate, 1))}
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
                    : legDate === today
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
                {sortedTrips.map((trip, index) => {
                  const day = tripDay.get(trip.id) ?? legDate;
                  const startsDay =
                    isFlexible &&
                    (index === 0 ||
                      tripDay.get(sortedTrips[index - 1].id) !== day);
                  return (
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
                    {startsDay ? (
                      <h3
                        className={cn(
                          "mb-2 font-date text-sm font-medium",
                          day === legDate
                            ? "text-primary-700 dark:text-primary-300"
                            : "text-foreground"
                        )}
                      >
                        {formatDate(day, locale, {
                          weekday: "long",
                          day: "numeric",
                          month: "short",
                        })}
                        {day === legDate ? ` · ${t("chosenDay")}` : ""}
                      </h3>
                    ) : null}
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
                  );
                })}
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
