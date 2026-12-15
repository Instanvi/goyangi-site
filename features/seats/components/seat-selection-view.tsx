"use client";

import { use, useCallback, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Bus } from "@phosphor-icons/react";
import { fetchCities } from "@/features/trips/api/trips.service";
import { useTripDetail } from "@/features/trips/hooks/use-trips";
import { useTripSeatsLive } from "@/features/seats/hooks/use-seats";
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
import { Button } from "@/components/ui/button";
import {
  formatDate,
  formatTime,
  formatXAF,
  hasDeparted,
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
    setSelectedTrip,
    restoreSelectedTrip,
    setPassengerCount,
    setSegment,
    toggleSeat,
    peekSeatToDisplace,
    ensureSoftHoldHolderId,
    startHoldTimer,
  } = useBookingStore();
  const [togglingSeat, setTogglingSeat] = useState<string | null>(null);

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

  const { data: cities = [] } = useQuery({
    queryKey: ["towns"],
    queryFn: fetchCities,
    staleTime: DIRECTORY_QUERY_STALE_MS,
    gcTime: DIRECTORY_QUERY_GC_MS,
  });

  const remaining = Math.max(0, targetPax - selectedSeats.length);
  const fallbackUnit =
    segmentPriceMinor ?? seatMap?.priceMinor ?? trip?.priceMinor ?? 0;

  const { totalPrice, appliedRules } = useMemo(() => {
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

  const tripDeparted = Boolean(trip && hasDeparted(trip.departureAt));
  const canContinue =
    selectedSeats.length === targetPax &&
    Boolean(trip) &&
    !tripDeparted &&
    !togglingSeat;

  const handleToggleSeat = useCallback(
    async (seatNumber: string) => {
      if (!trip || tripDeparted || togglingSeat) return;
      const normalized = seatNumber.trim().toUpperCase();
      const selected = useBookingStore.getState().selectedSeats;
      const isSelected = selected.includes(normalized);

      setTogglingSeat(normalized);
      try {
        if (isSelected) {
          await releaseSeat(normalized);
          toggleSeat(normalized);
          return;
        }

        const displace = peekSeatToDisplace();
        if (displace) {
          await releaseSeat(displace);
        }

        const result = await holdSeat(normalized);
        if (!result.ok) {
          toast.error(result.message ?? "Seat is no longer available");
          return;
        }
        toggleSeat(normalized);
        startHoldTimer(15);
      } finally {
        setTogglingSeat(null);
      }
    },
    [
      trip,
      tripDeparted,
      togglingSeat,
      holdSeat,
      releaseSeat,
      toggleSeat,
      peekSeatToDisplace,
      startHoldTimer,
    ]
  );

  const handleContinue = () => {
    if (!canContinue || !trip || tripDeparted) return;
    startHoldTimer(15);
    router.push(`/${locale}/booking/${trip.id}/passengers`);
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
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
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
        <h1 className="font-heading text-lg font-semibold text-foreground sm:text-xl">
          {t("title")}
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {t("subtitle", { count: targetPax })}
        </p>
        {tripDeparted && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
          >
            {t("tripDeparted")}
          </p>
        )}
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
                disabled={!canContinue}
                onClick={handleContinue}
                className="mt-5 w-full"
              >
                <span>
                  {canContinue
                    ? t("continue")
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
            disabled={!canContinue}
            onClick={handleContinue}
            className="min-h-[48px] shrink-0"
          >
            {canContinue ? t("continue") : t("selectMore", { remaining })}
          </Button>
        </div>
      </div>
    </main>
  );
}
