"use client";

import { use, useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Bus } from "@phosphor-icons/react";
import { getTripById, getTripSeats } from "@/lib/api/trips";
import { useBookingStore } from "@/store/booking";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { SegmentPicker } from "@/components/seat-map/SegmentPicker";
import { formatDate, formatTime, formatXAF, toISODateString } from "@/lib/utils";

const SeatMap = dynamic(
  () => import("@/components/seat-map/SeatMap").then((m) => m.SeatMap),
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
    setSelectedTrip,
    setSegment,
    toggleSeat,
    startHoldTimer,
  } = useBookingStore();

  const targetPax = paxParam > 0 ? paxParam : passengerCount || 1;

  const { data: fetchedTrip, isLoading: tripLoading } = useQuery({
    queryKey: ["trip", tripId],
    queryFn: () => getTripById(tripId),
    enabled: !selectedTrip || selectedTrip.id !== tripId,
  });

  const trip = selectedTrip?.id === tripId ? selectedTrip : fetchedTrip ?? null;

  useEffect(() => {
    if (fetchedTrip && (selectedTrip?.id !== fetchedTrip.id || (paxParam > 0 && passengerCount !== paxParam))) {
      setSelectedTrip(fetchedTrip, targetPax);
    } else if (trip && paxParam > 0 && passengerCount !== paxParam) {
      setSelectedTrip(trip, paxParam);
    }
  }, [fetchedTrip, trip, selectedTrip?.id, paxParam, passengerCount, targetPax, setSelectedTrip]);

  const { data: seatMap, isLoading: seatsLoading } = useQuery({
    queryKey: ["seats", trip?.id],
    queryFn: () => getTripSeats(trip!.id),
    enabled: Boolean(trip),
  });

  const remaining = Math.max(0, targetPax - selectedSeats.length);
  const unitPrice = segmentPriceMinor ?? seatMap?.priceMinor ?? trip?.priceMinor ?? 0;
  const totalPrice = unitPrice * selectedSeats.length;
  const canContinue = selectedSeats.length === targetPax && Boolean(trip);

  const handleContinue = () => {
    if (!canContinue || !trip) return;
    startHoldTimer(15);
    router.push(`/${locale}/booking/${trip.id}/checkout`);
  };

  const backDate = trip ? toISODateString(trip.departureAt) : "";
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
          href={`/${locale}/search?from=${trip?.originCity.toLowerCase() ?? "douala"}&to=${trip?.destinationCity.toLowerCase() ?? "yaounde"}&date=${backDate}&pax=${targetPax}`}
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
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        {/* Segment Picker + Seat Map */}
        <div>
          {trip && trip.stops && trip.stops.length >= 2 && (
            <SegmentPicker
              stops={trip.stops}
              basePriceMinor={seatMap?.priceMinor ?? trip.priceMinor}
              boardingStopId={boardingStopId}
              alightingStopId={alightingStopId}
              onChangeSegment={setSegment}
            />
          )}
          {tripLoading || seatsLoading || !trip || !seatMap ? (
            <div className="h-[460px] animate-pulse rounded-2xl border border-border bg-muted/60" />
          ) : (
            <SeatMap
              seatMap={seatMap}
              selectedSeats={selectedSeats}
              onToggleSeat={toggleSeat}
            />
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
                      backgroundColor: trip.organizationAccentColor || "#3563FF",
                    }}
                  >
                    {shortName}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-foreground">
                      {trip.originCity} → {trip.destinationCity}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDate(trip.departureAt, locale)} ·{" "}
                      {formatTime(trip.departureAt, locale)} ·{" "}
                      {trip.busClass.toUpperCase()}
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">{t("selectedSeats")}</span>
                    <span className="tabular-nums font-bold text-foreground">
                      {selectedSeats.length > 0
                        ? selectedSeats.join(", ")
                        : t("noSeatsSelected")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Fare</span>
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

                <button
                  type="button"
                  disabled={!canContinue}
                  onClick={handleContinue}
                  className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-600 disabled:opacity-45"
                >
                  <span>
                    {canContinue
                      ? t("continue")
                      : t("selectMore", { remaining })}
                  </span>
                  {canContinue && <ArrowRight size={16} weight="bold" />}
                </button>
              </>
            )}
          </div>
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
            <div className="tabular-nums font-heading text-lg font-extrabold text-foreground">
              {formatXAF(totalPrice, locale)}
            </div>
          </div>
          <button
            type="button"
            disabled={!canContinue}
            onClick={handleContinue}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white shadow-xs disabled:opacity-45"
          >
            {canContinue ? t("continue") : t("selectMore", { remaining })}
          </button>
        </div>
      </div>
    </main>
  );
}
