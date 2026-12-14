"use client";

import { use } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Bus } from "@phosphor-icons/react";
import { getCities } from "@/features/trips/api/trips.service";
import { useTripDetail } from "@/features/trips/hooks/use-trips";
import { useTripSeatsLive } from "@/features/seats/hooks/use-seats";
import { StationStatusBadge } from "@/features/trips/components/station-status-badge";
import { cityIdForUrl } from "@/lib/cities";
import {
  DIRECTORY_QUERY_GC_MS,
  DIRECTORY_QUERY_STALE_MS,
} from "@/lib/cache/query-defaults";
import { useBookingStore } from "@/store/booking";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { ChosenStops } from "@/components/seat-map/ChosenStops";
import { SegmentPicker } from "@/components/seat-map/SegmentPicker";
import { Button } from "@/components/ui/button";
import {
  cn,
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
    loading: () => (
      <div className="h-[460px] animate-pulse rounded-2xl border border-border bg-muted/60" />
    ),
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
    checkoutMode,
    setSelectedTrip,
    restoreSelectedTrip,
    setPassengerCount,
    setSegment,
    toggleSeat,
    setCheckoutMode,
    startHoldTimer,
  } = useBookingStore();

  const targetPax = paxParam > 0 ? paxParam : passengerCount || 1;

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
  } = useTripSeatsLive(trip?.id ?? null, Boolean(trip));

  const { data: cities = [] } = useQuery({
    queryKey: ["towns"],
    queryFn: getCities,
    staleTime: DIRECTORY_QUERY_STALE_MS,
    gcTime: DIRECTORY_QUERY_GC_MS,
  });

  const remaining = Math.max(0, targetPax - selectedSeats.length);
  const unitPrice = segmentPriceMinor ?? seatMap?.priceMinor ?? trip?.priceMinor ?? 0;
  const totalPrice = unitPrice * selectedSeats.length;
  const tripDeparted = Boolean(trip && hasDeparted(trip.departureAt));
  const canContinue =
    selectedSeats.length === targetPax && Boolean(trip) && !tripDeparted;

  const handleContinue = () => {
    if (!canContinue || !trip || tripDeparted) return;
    startHoldTimer(15);
    router.push(`/${locale}/booking/${trip.id}/checkout`);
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

      <BookingStepper currentStep={2} />

      <div className="mb-6">
        <h1 className="font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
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
            trip && <ChosenStops trip={trip} />
          )}
          {tripLoading || seatsLoading || !trip || !seatMap ? (
            <div className="h-[460px] animate-pulse rounded-2xl border border-border bg-muted/60" />
          ) : (
            <div className="space-y-3">
              {seatMap.originStation ? (
                <StationStatusBadge
                  operatingStatus={seatMap.originStation.operatingStatus}
                  connectivity={seatMap.originStation.connectivity}
                />
              ) : null}
              <SeatMap
                seatMap={seatMap}
                selectedSeats={selectedSeats}
                onToggleSeat={toggleSeat}
                liveConnected={liveConnected}
              />
            </div>
          )}
        </div>

        {/* Desktop Sticky Summary */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-border bg-card p-5 shadow-sm">
            {trip && (
              <>
                <div className="flex items-center gap-2.5 border-b border-border pb-4">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-xs font-extrabold text-white"
                    style={{
                      backgroundColor: trip.organizationAccentColor || "#A00C0C",
                    }}
                  >
                    {shortName}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-foreground">
                      {trip.originCity} → {trip.destinationCity}
                    </div>
                    {trip.originName && (
                      <div className="text-xs text-muted-foreground">
                        {trip.originName} → {trip.destinationName}
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground">
                      {formatDate(trip.departureAt, locale)} ·{" "}
                      {formatTime(trip.departureAt, locale)} ·{" "}
                      {trip.busClass.toUpperCase()}
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-primary-900/60 dark:text-primary-100/60">
                      {t("selectedSeats")}
                    </span>
                    <span className="tabular-nums font-bold text-foreground">
                      {selectedSeats.length > 0
                        ? selectedSeats.join(", ")
                        : t("noSeatsSelected")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-primary-900/60 dark:text-primary-100/60">
                      Fare
                    </span>
                    <span className="tabular-nums text-foreground">
                      {t("pricePerSeat", { price: formatXAF(unitPrice, locale) })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-3 text-base font-extrabold">
                    <span>{t("total")}</span>
                    <span className="tabular-nums text-primary-600 dark:text-primary-400">
                      {formatXAF(totalPrice, locale)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-border p-1">
                  <button
                    type="button"
                    onClick={() => setCheckoutMode("book")}
                    className={cn(
                      "rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors",
                      checkoutMode === "book"
                        ? "bg-primary-500 text-white"
                        : "text-primary-900/60 hover:text-foreground dark:text-primary-100/60"
                    )}
                  >
                    {t("modePayNow")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutMode("reserve")}
                    className={cn(
                      "rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors",
                      checkoutMode === "reserve"
                        ? "bg-primary-500 text-white"
                        : "text-primary-900/60 hover:text-foreground dark:text-primary-100/60"
                    )}
                  >
                    {t("modeHold")}
                  </button>
                </div>
                <p className="mt-2 text-[11px] leading-snug text-primary-900/55 dark:text-primary-100/55">
                  {checkoutMode === "book"
                    ? t("modeHintPay")
                    : t("modeHintHold")}
                </p>

                <Button
                  type="button"
                  disabled={!canContinue}
                  onClick={handleContinue}
                  className="mt-4 w-full"
                >
                  <span>
                    {canContinue
                      ? checkoutMode === "book"
                        ? t("continuePay")
                        : t("continueHold")
                      : t("selectMore", { remaining })}
                  </span>
                  {canContinue && <ArrowRight size={16} weight="bold" />}
                </Button>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Thumb-Zone Bar */}
      <div className="pb-safe fixed inset-x-0 bottom-[64px] z-30 border-t border-border bg-card/95 px-4 pt-3 shadow-lg backdrop-blur-md md:bottom-0 lg:hidden">
        <div className="mx-auto max-w-xl space-y-2.5">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-border p-1">
            <button
              type="button"
              onClick={() => setCheckoutMode("book")}
              className={cn(
                "rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors",
                checkoutMode === "book"
                  ? "bg-primary-500 text-white"
                  : "text-primary-900/60 dark:text-primary-100/60"
              )}
            >
              {t("modePayNow")}
            </button>
            <button
              type="button"
              onClick={() => setCheckoutMode("reserve")}
              className={cn(
                "rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors",
                checkoutMode === "reserve"
                  ? "bg-primary-500 text-white"
                  : "text-primary-900/60 dark:text-primary-100/60"
              )}
            >
              {t("modeHold")}
            </button>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-primary-900/60 dark:text-primary-100/60">
                <Bus size={14} />
                <span>
                  {selectedSeats.length > 0
                    ? `${t("selectedSeats")}: ${selectedSeats.join(", ")}`
                    : t("noSeatsSelected")}
                </span>
              </div>
              <div className="tabular-nums font-heading text-lg font-extrabold text-foreground">
                {formatXAF(totalPrice, locale)}
              </div>
            </div>
            <Button
              type="button"
              disabled={!canContinue}
              onClick={handleContinue}
              className="min-h-[48px] shrink-0"
            >
              {canContinue
                ? checkoutMode === "book"
                  ? t("continuePay")
                  : t("continueHold")
                : t("selectMore", { remaining })}
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
