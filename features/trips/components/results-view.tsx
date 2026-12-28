"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { parseAsInteger, parseAsString, useQueryState } from "nuqs";
import { Funnel } from "@phosphor-icons/react";
import { SearchCard } from "@/components/search/SearchCard";
import { useAmenities } from "@/features/amenities/hooks/use-amenities";
import { useOrganizations } from "@/features/organizations/hooks/use-organizations";
import { prefetchTripSeatMap } from "@/features/seats/hooks/use-seats";
import { DatePriceStrip } from "@/features/trips/components/date-price-strip";
import {
  PaymentTrustStrip,
  ResultsHeading,
  ResultsSort,
  RoundTripLegs,
  shortDay,
} from "@/features/trips/components/results-header";
import {
  ResultsEmpty,
  ResultsError,
  ResultsList,
} from "@/features/trips/components/results-list";
import {
  MobileFilterDrawer,
  TripFilterPanel,
} from "@/features/trips/components/trip-filter-panel";
import {
  FilterPanelSkeleton,
  ResultsListSkeleton,
} from "@/features/trips/components/trip-results-skeleton";
import { useTripFilters } from "@/features/trips/hooks/use-trip-filters";
import {
  prefetchSegmentSearch,
  prefetchTripDetail,
  useDatePrices,
  useMultiDaySegmentSearch,
  usePrefetchAdjacentSearchDays,
  useSegmentSearch,
  useTripConnections,
} from "@/features/trips/hooks/use-trips";
import type { SaleMode } from "@/features/trips/lib/origin-bookability";
import {
  flexibleDaysAround,
  mergeTripDays,
  sortTrips,
} from "@/features/trips/lib/results";
import type { TripConnection } from "@/features/trips/types";
import { findCity } from "@/lib/cities";
import type { AmenityCatalogItem, City, OnlineTrip, Operator } from "@/lib/types";
import { addDaysISO, formatDate, getTodayISO } from "@/lib/utils";
import { useBookingStore } from "@/store/booking";

interface ResultsClientProps {
  cities: City[];
  operators: Operator[];
  amenities?: AmenityCatalogItem[];
}

function resolveCity(cities: City[], param: string, fallbackIndex: number): City {
  return (
    findCity(cities, param) ??
    cities[fallbackIndex] ??
    ({ id: param, slug: param, name: param } as City)
  );
}

export function ResultsClient({
  cities,
  operators: initialOperators,
  amenities: initialAmenities = [],
}: ResultsClientProps) {
  const t = useTranslations("search");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const setSelectedTrip = useBookingStore((s) => s.setSelectedTrip);
  const setSelectedConnection = useBookingStore((s) => s.setSelectedConnection);
  const setPendingReturn = useBookingStore((s) => s.setPendingReturn);
  const { data: operators = initialOperators } = useOrganizations({
    initialData: initialOperators,
  });
  const { data: amenityCatalog = [] } = useAmenities(initialAmenities);

  const today = getTodayISO();
  const defaultFromId = cities[0]?.id ?? "";
  const defaultToId =
    cities.find((c) => c.id !== defaultFromId)?.id ?? cities[1]?.id ?? "";

  const [from, setFrom] = useQueryState("from", parseAsString.withDefault(defaultFromId));
  const [to, setTo] = useQueryState("to", parseAsString.withDefault(defaultToId));
  const [date, setDate] = useQueryState("date", parseAsString.withDefault(today));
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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Resolve id, slug, or legacy name params to the towns directory entry
  const fromCity = resolveCity(cities, from, 0);
  const toCity = resolveCity(cities, to, 1);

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

  const flexDays = useMemo(
    () => (isFlexible ? flexibleDaysAround(legDate, minLegDate) : []),
    [isFlexible, legDate, minLegDate]
  );
  const flexSearch = useMultiDaySegmentSearch(legFrom.id, legTo.id, flexDays, isFlexible);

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

  const { trips, tripDay } = useMemo(
    () =>
      mergeTripDays([
        { day: legDate, trips: tripsResponse ?? [] },
        ...(isFlexible ? flexSearch.days : []),
      ]),
    [tripsResponse, legDate, isFlexible, flexSearch.days]
  );

  const {
    data: calendar,
    isLoading: calendarLoading,
    isPlaceholderData: calendarStale,
  } = useDatePrices(legFrom.id, legTo.id);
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
  const connections = connectionsLoading ? [] : (connectionSearch?.connections ?? []);

  const { filters, updateFilters, resetFilters, filteredTrips, activeFilterCount } =
    useTripFilters(trips, operatorParam);
  const sortedTrips = useMemo(
    () => sortTrips(filteredTrips, sort, isFlexible ? tripDay : undefined),
    [filteredTrips, sort, isFlexible, tripDay]
  );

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

  /** First day with a bus after the selected one, for trips closed to online sale today. */
  const nextAvailableDay = useMemo(
    () =>
      (datePrices ?? [])
        .map((entry) => entry.date)
        .filter((day) => day > legDate)
        .sort()[0],
    [datePrices, legDate]
  );
  const showNextDay = nextAvailableDay ? () => selectDay(nextAvailableDay) : undefined;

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

  const handleSelectConnection = (connection: TripConnection, mode: SaleMode) => {
    setSelectedConnection(connection, pax, mode);
    rememberReturnLeg(connection.legs.map((connectionLeg) => connectionLeg.tripId));
    router.push(`/${locale}/booking/connection/seats?pax=${pax}`);
  };

  const filterPanel = isFirstLoad ? (
    <FilterPanelSkeleton />
  ) : (
    <TripFilterPanel
      trips={trips}
      operators={operators}
      amenityCatalog={amenityCatalog}
      filters={filters}
      onChange={updateFilters}
    />
  );

  const dateLabel = isFlexible
    ? t("flexibleRange", {
        from: shortDay(flexDays.find((day) => day < legDate) ?? legDate, locale),
        to: shortDay(addDaysISO(legDate, 3), locale),
      })
    : formatDate(legDate, locale, { weekday: "long", day: "numeric", month: "short" });
  const hasResults = filteredTrips.length > 0;

  return (
    <div className="min-h-dvh bg-white dark:bg-neutral-950">
      {/* Sticky strip: full-bleed card chrome; fields stay max-w-6xl */}
      <div className="sticky top-[calc(var(--spacing)*14+1px)] z-30 w-full border-b border-border bg-background/95 shadow-sm backdrop-blur-md lg:top-[calc(var(--spacing)*15+1px)]">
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
          <PaymentTrustStrip />
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
        {isRoundTrip ? (
          <RoundTripLegs
            from={fromCity}
            to={toCity}
            date={date}
            returnDate={returnDate}
            isReturnLeg={isReturnLeg}
            onSwitch={(next) =>
              void setLeg(next === "out" ? null : "return", { scroll: false })
            }
          />
        ) : null}

        <ResultsHeading
          from={legFrom}
          to={legTo}
          dateLabel={dateLabel}
          pax={pax}
          isRoundTrip={isRoundTrip}
          isLoading={isLoading}
          isFetching={isFetching}
          count={sortedTrips.length}
        />

        <DatePriceStrip
          selectedDay={legDate}
          minDay={minLegDate}
          datePrices={datePrices}
          isLoading={calendarLoading || calendarStale}
          onSelect={selectDay}
          onPrefetch={(day) =>
            void prefetchSegmentSearch(queryClient, legFrom.id, legTo.id, day)
          }
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[235px_1fr]">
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
              {filterPanel}
            </div>
          </aside>

          <div className="rounded-[5px] bg-white p-3 sm:p-4 dark:bg-card">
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

            <ResultsSort
              sort={sort}
              onSortChange={(value) => void setSort(value)}
              isLoading={isLoading}
              cheapestPrice={
                hasResults ? Math.min(...filteredTrips.map((trip) => trip.priceMinor)) : undefined
              }
              fastestDuration={
                hasResults
                  ? Math.min(...filteredTrips.map((trip) => trip.estimatedDurationMin))
                  : undefined
              }
            />

            {(isLoading || (!isError && sortedTrips.length === 0 && connectionsLoading)) && (
              <ResultsListSkeleton />
            )}

            {isError && <ResultsError onRetry={() => void refetch()} />}

            {!isLoading &&
              !isError &&
              !connectionsLoading &&
              sortedTrips.length === 0 &&
              connections.length === 0 && (
                <ResultsEmpty
                  filteredOut={trips.length > 0}
                  isToday={legDate === today}
                  nextAvailableDay={nextAvailableDay}
                  onNextDay={showNextDay}
                  onClearFilters={activeFilterCount > 0 ? resetFilters : undefined}
                />
              )}

            {!isLoading && !isError && (
              <ResultsList
                trips={sortedTrips}
                connections={connections}
                tripDay={tripDay}
                selectedDay={legDate}
                groupByDay={isFlexible}
                pax={pax}
                onSelectTrip={handleSelectTrip}
                onSelectConnection={handleSelectConnection}
                onNextDay={showNextDay}
              />
            )}
          </div>
        </div>

        <MobileFilterDrawer
          open={mobileFiltersOpen}
          onOpenChange={setMobileFiltersOpen}
          onReset={resetFilters}
          resultCount={sortedTrips.length}
        >
          {filterPanel}
        </MobileFilterDrawer>
      </main>
    </div>
  );
}
