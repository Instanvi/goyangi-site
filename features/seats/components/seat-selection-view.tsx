"use client";

import {
  use,
  useCallback,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Bus, X } from "@phosphor-icons/react";
import { fetchCities } from "@/features/trips/api/trips.service";
import { useTripDetail } from "@/features/trips/hooks/use-trips";
import {
  applyOptimisticSeatPatch,
  isHoldRefused,
  SEAT_KEYS,
  useTripSeatsLive,
} from "@/features/seats/hooks/use-seats";
import type { LiveSeatMap } from "@/features/seats/types";
import { mergeAppliedRules } from "@/features/bookings/lib/fare";
import {
  prefetchSeatQuote,
  useSeatQuote,
} from "@/features/pricing/hooks/use-pricing";
import { getSaleOptions, resolveSaleMode } from "@/features/trips/lib/origin-bookability";
import { cityIdForUrl } from "@/lib/cities";
import {
  DIRECTORY_QUERY_GC_MS,
  DIRECTORY_QUERY_STALE_MS,
} from "@/lib/cache/query-defaults";
import { useBookingStore } from "@/store/booking";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { ChosenStops } from "@/components/seat-map/ChosenStops";
import { SegmentPicker } from "@/components/seat-map/SegmentPicker";
import { SeatMapSkeleton, SeatSummarySkeleton } from "@/features/seats/components/seat-map-skeleton";
import type { PricingAppliedRule } from "@/features/pricing/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  formatDate,
  formatTime,
  formatXAF,
  hasDeparted,
  routeStopId,
  toISODateString,
} from "@/lib/utils";

const SeatMap = dynamic(
  () =>
    import("@/features/seats/components/seat-map").then((m) => m.SeatMap),
  {
    ssr: false,
    loading: () => <SeatMapSkeleton />,
  }
);

export default function SeatSelectionPage({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const { tripId } = use(params);
  const t = useTranslations("seats");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const paxParam = Number(searchParams.get("pax") || "0");

  const {
    selectedTrip,
    passengerCount,
    selectedSeats,
    boardingStopId,
    alightingStopId,
    segmentPriceMinor,
    softHoldHolderId,
    checkoutMode,
    setSelectedTrip,
    restoreSelectedTrip,
    setPassengerCount,
    setSegment,
    toggleSeat,
    peekSeatToDisplace,
    ensureSoftHoldHolderId,
    startHoldTimer,
  } = useBookingStore();
  const queryClient = useQueryClient();
  const [isContinuing, startContinueTransition] = useTransition();
  const [reserveBannerDismissed, setReserveBannerDismissed] = useState(false);
  /** Per-seat op generation so stale soft-hold acks cannot roll back newer taps. */
  const seatOpGenRef = useRef(new Map<string, number>());

  const targetPax = paxParam > 0 ? paxParam : passengerCount || 1;
  const holderId = softHoldHolderId || ensureSoftHoldHolderId();

  const { data: fetchedTrip, isLoading: tripLoading } = useTripDetail(
    !selectedTrip || selectedTrip.id !== tripId ? tripId : null
  );

  const trip = selectedTrip?.id === tripId ? selectedTrip : fetchedTrip ?? null;

  // Sync store during render (React-recommended external store adjustment).
  if (fetchedTrip && selectedTrip?.id !== fetchedTrip.id) {
    if (selectedTrip?.id) {
      setSelectedTrip(fetchedTrip, targetPax);
    } else {
      restoreSelectedTrip(fetchedTrip);
    }
  }
  if (paxParam > 0 && passengerCount !== paxParam) {
    setPassengerCount(paxParam);
  } else if (passengerCount < 1) {
    setPassengerCount(targetPax);
  }

  const {
    data: seatMap,
    isLoading: seatsLoading,
    liveConnected,
    holdSeat,
    releaseSeat,
  } = useTripSeatsLive(trip?.id ?? null, Boolean(trip), holderId);

  const patchSeatOptimistic = useCallback(
    (seat: string, action: "hold" | "release") => {
      if (!trip) return;
      queryClient.setQueryData<LiveSeatMap>(SEAT_KEYS.map(trip.id), (current) =>
        current ? applyOptimisticSeatPatch(current, seat, action) : current
      );
    },
    [queryClient, trip]
  );

  const bumpSeatGen = useCallback((seat: string) => {
    const next = (seatOpGenRef.current.get(seat) ?? 0) + 1;
    seatOpGenRef.current.set(seat, next);
    return next;
  }, []);

  const { data: cities = [] } = useQuery({
    queryKey: ["towns"],
    queryFn: fetchCities,
    staleTime: DIRECTORY_QUERY_STALE_MS,
    gcTime: DIRECTORY_QUERY_GC_MS,
  });

  const remaining = Math.max(0, targetPax - selectedSeats.length);
  const fallbackUnit =
    segmentPriceMinor ?? seatMap?.priceMinor ?? trip?.priceMinor ?? 0;

  // Seat-map prices cover the whole route; the quote prices the chosen stops.
  const seatQuoteInput = useMemo(() => {
    if (!trip || selectedSeats.length === 0) return null;
    return {
      tripId: trip.id,
      channel: "online" as const,
      seats: selectedSeats.map((seatNumber) => ({
        seatNumber,
        boardingStopId: routeStopId(boardingStopId),
        alightingStopId: routeStopId(alightingStopId),
      })),
    };
  }, [trip, selectedSeats, boardingStopId, alightingStopId]);
  const { data: seatQuote } = useSeatQuote(seatQuoteInput);

  const mapFare = useMemo(() => {
    const rulesByKey = new Map<string, PricingAppliedRule>();
    let sum = 0;
    for (const seat of selectedSeats) {
      const key = seat.trim().toUpperCase();
      const priced = seatMap?.seatPrices?.[key];
      sum += priced?.priceMinor ?? fallbackUnit;
      const breakdown = priced?.breakdown as
        | { appliedRules?: PricingAppliedRule[] }
        | undefined;
      for (const rule of breakdown?.appliedRules ?? []) {
        if (!rule || rule.deltaMinor === 0) continue;
        const rk = `${rule.dimension}:${rule.label}`;
        const existing = rulesByKey.get(rk);
        if (existing) existing.deltaMinor += rule.deltaMinor;
        else rulesByKey.set(rk, { ...rule });
      }
    }
    return {
      totalPrice: sum,
      appliedRules: Array.from(rulesByKey.values()),
    };
  }, [selectedSeats, seatMap?.seatPrices, fallbackUnit]);

  const totalPrice = seatQuote?.subtotalMinor ?? mapFare.totalPrice;
  const appliedRules = seatQuote
    ? mergeAppliedRules(seatQuote)
    : mapFare.appliedRules;

  const tripDeparted = Boolean(trip && hasDeparted(trip.departureAt));
  const saleOptions = getSaleOptions({
    origin: seatMap?.originStation ?? {
      operatingStatus: trip?.originOperatingStatus,
      connectivity: trip?.originConnectivity,
    },
    departureAt: trip?.tripDepartureAt ?? trip?.departureAt,
    allowReservations: trip?.allowOnlineReservations,
  });
  const reserveMode = resolveSaleMode(checkoutMode, saleOptions) === "reserve";
  const saleBlocked = Boolean(
    trip && !saleOptions.canBook && !saleOptions.canReserve
  );
  const canContinue =
    selectedSeats.length === targetPax &&
    Boolean(trip) &&
    !tripDeparted &&
    !saleBlocked;

  const handleToggleSeat = useCallback(
    (seatNumber: string) => {
      if (!trip || tripDeparted || saleBlocked) return;
      const normalized = seatNumber.trim().toUpperCase();
      const selected = useBookingStore.getState().selectedSeats;
      const isSelected = selected.includes(normalized);
      const gen = bumpSeatGen(normalized);

      if (isSelected) {
        toggleSeat(normalized);
        patchSeatOptimistic(normalized, "release");
        void releaseSeat(normalized).then((result) => {
          if (seatOpGenRef.current.get(normalized) !== gen) return;
          if (!result.ok && result.code !== "timeout") {
            toggleSeat(normalized);
            patchSeatOptimistic(normalized, "hold");
            toast.error(result.message ?? "Could not release seat");
          }
        });
        return;
      }

      const displace = peekSeatToDisplace();
      if (displace) {
        const displaceGen = bumpSeatGen(displace);
        patchSeatOptimistic(displace, "release");
        void releaseSeat(displace).then((result) => {
          if (seatOpGenRef.current.get(displace) !== displaceGen) return;
          if (!result.ok) {
            patchSeatOptimistic(displace, "hold");
          }
        });
      }

      toggleSeat(normalized);
      patchSeatOptimistic(normalized, "hold");
      startHoldTimer();

      void holdSeat(normalized).then((result) => {
        if (seatOpGenRef.current.get(normalized) !== gen) return;
        if (isHoldRefused(result)) {
          toggleSeat(normalized);
          patchSeatOptimistic(normalized, "release");
          toast.error(result.message ?? "Seat is no longer available");
        }
      });
    },
    [
      trip,
      tripDeparted,
      saleBlocked,
      bumpSeatGen,
      holdSeat,
      releaseSeat,
      toggleSeat,
      peekSeatToDisplace,
      patchSeatOptimistic,
      startHoldTimer,
    ]
  );

  const handleContinue = () => {
    if (!canContinue || !trip || tripDeparted || isContinuing) return;
    startHoldTimer();
    const board = routeStopId(boardingStopId);
    const alight = routeStopId(alightingStopId);
    void prefetchSeatQuote(queryClient, {
      tripId: trip.id,
      channel: "online",
      seats: selectedSeats.map((seatNumber) => ({
        seatNumber,
        boardingStopId: board || undefined,
        alightingStopId: alight || undefined,
      })),
    });
    startContinueTransition(() => {
      router.push(`/${locale}/booking/${trip.id}/passengers`);
    });
  };

  const backDate = trip ? toISODateString(trip.departureAt) : "";
  const backFrom = trip
    ? cityIdForUrl(cities, trip.originCity) || trip.originCity.toLowerCase()
    : cities[0]?.id ?? "";
  const backTo = trip
    ? cityIdForUrl(cities, trip.destinationCity) ||
      trip.destinationCity.toLowerCase()
    : cities[1]?.id ?? "";
  const shortName =
    trip?.organizationShortName ||
    (trip?.organizationName ?? "GO")
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-36 pt-6 sm:px-6 lg:pb-16 lg:px-8">
      <div className="mb-4">
        <Link
          href={`/${locale}/search?from=${encodeURIComponent(backFrom)}&to=${encodeURIComponent(backTo)}&date=${backDate}&pax=${targetPax}`}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} weight="bold" />
          Back to results
        </Link>
      </div>

      <BookingStepper
        currentStep={2}
        tripId={trip?.id}
        canReachSeats={Boolean(trip?.id)}
      />

      <div className="mb-4">
        <h1 className="font-heading text-lg font-medium text-foreground sm:text-xl">
          {t("title")}
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {t("subtitle", { count: targetPax })}
        </p>
        {tripDeparted && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
          >
            {t("tripDeparted")}
          </p>
        )}
        {!tripDeparted && saleBlocked ? (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
          >
            {saleOptions.bookBlock === "offline_same_day"
              ? t("offlineSameDay")
              : t("stationClosed")}
          </p>
        ) : null}
        {!tripDeparted && !saleBlocked && reserveMode && !reserveBannerDismissed ? (
          <Alert
            variant="warning"
            className="mt-3 border-amber-200 bg-amber-50 pr-10 text-black [&>svg]:text-black"
          >
            <AlertDescription className="pr-2 text-sm font-medium text-black">
              {t("reserveOnlyBanner")}
            </AlertDescription>
            <button
              type="button"
              onClick={() => setReserveBannerDismissed(true)}
              aria-label={t("dismissBanner")}
              className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-md text-black hover:bg-black/5"
            >
              <X size={16} weight="bold" aria-hidden="true" />
            </button>
          </Alert>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        {/* Segment Picker + Seat Map */}
        <div>
          {trip && trip.stops && trip.stops.length > 2 ? (
            <SegmentPicker
              stops={trip.stops}
              basePriceMinor={segmentPriceMinor ?? trip.priceMinor}
              boardingStopId={boardingStopId}
              alightingStopId={alightingStopId}
              onChangeSegment={setSegment}
            />
          ) : (
            /* Desktop sidebar already shows route — keep stops only on mobile */
            trip && <ChosenStops trip={trip} className="lg:hidden" />
          )}
          {tripLoading || seatsLoading || !trip || !seatMap ? (
            <SeatMapSkeleton />
          ) : (
            <SeatMap
              seatMap={seatMap}
              selectedSeats={selectedSeats}
              onToggleSeat={(seat) => void handleToggleSeat(seat)}
              liveConnected={liveConnected}
            />
          )}
        </div>

        {/* Desktop Sticky Summary */}
        <aside className="hidden lg:block">
          {tripLoading || !trip ? (
            <SeatSummarySkeleton />
          ) : (
            <div className="sticky top-24 space-y-5 rounded-md border border-border p-6">
              <div className="flex items-center gap-2.5 border-b border-border pb-5">
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-medium text-white"
                  style={{
                    backgroundColor: trip.organizationAccentColor || "#A00C0C",
                  }}
                >
                  {shortName}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground">
                    {trip.organizationName}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {trip.originCity} → {trip.destinationCity}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(trip.departureAt, locale)} ·{" "}
                    {formatTime(trip.departureAt, locale)}
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    {t("selectedSeats")}
                  </span>
                  <span className="tabular-nums font-medium text-foreground">
                    {selectedSeats.length > 0
                      ? selectedSeats.join(", ")
                      : t("noSeatsSelected")}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Fare</span>
                  <span className="tabular-nums text-foreground">
                    {selectedSeats.length > 0
                      ? formatXAF(totalPrice, locale)
                      : t("pricePerSeat", {
                          price: formatXAF(fallbackUnit, locale),
                        })}
                  </span>
                </div>
                {appliedRules.map((rule, i) => (
                  <div
                    key={`${rule.dimension}-${rule.label}-${i}`}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="text-muted-foreground">{rule.label}</span>
                    <span className="tabular-nums text-foreground">
                      {rule.deltaMinor >= 0 ? "+" : ""}
                      {formatXAF(rule.deltaMinor, locale)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-border pt-3 text-base font-medium">
                  <span>{t("total")}</span>
                  <span className="tabular-nums text-primary-600 dark:text-primary-400">
                    {formatXAF(totalPrice, locale)}
                  </span>
                </div>
              </div>

              <Button
                type="button"
                disabled={!canContinue || isContinuing}
                aria-busy={isContinuing}
                onClick={handleContinue}
                className="mt-5 w-full"
              >
                <span>
                  {canContinue || remaining === 0
                    ? reserveMode
                      ? t("continueHold")
                      : t("continue")
                    : t("selectMore", { remaining })}
                </span>
                {canContinue && <ArrowRight size={16} weight="bold" />}
              </Button>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Sticky Thumb-Zone Bar */}
      <div className="pb-safe fixed inset-x-0 bottom-[64px] z-30 border-t border-border bg-card/95 px-4 pt-3 shadow-lg backdrop-blur-md md:bottom-0 lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Bus size={14} />
              <span>
                {selectedSeats.length > 0
                  ? `${t("selectedSeats")}: ${selectedSeats.join(", ")}`
                  : t("noSeatsSelected")}
              </span>
            </div>
            <div className="tabular-nums font-heading text-lg font-medium text-foreground">
              {formatXAF(totalPrice, locale)}
            </div>
          </div>
          <Button
            type="button"
            disabled={!canContinue || isContinuing}
            aria-busy={isContinuing}
            onClick={handleContinue}
            className="min-h-[48px] shrink-0"
          >
            {canContinue || remaining === 0
              ? reserveMode
                ? t("continueHold")
                : t("continue")
              : t("selectMore", { remaining })}
          </Button>
        </div>
      </div>
    </main>
  );
}
