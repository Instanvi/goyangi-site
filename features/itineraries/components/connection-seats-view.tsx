"use client";

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { redirect, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { toast } from "sonner";
import { useTripSeatsLive } from "@/features/seats/hooks/use-seats";
import { CONNECTION_LEG_NUMBERS } from "@/features/trips/constants";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { SeatMapSkeleton } from "@/features/seats/components/seat-map-skeleton";
import { Button } from "@/components/ui/button";
import { useBookingStore } from "@/store/booking";
import { cn, formatTime, formatXAF } from "@/lib/utils";

const SeatMap = dynamic(
  () =>
    import("@/features/seats/components/seat-map").then((m) => m.SeatMap),
  {
    ssr: false,
    loading: () => <SeatMapSkeleton />,
  }
);

export default function ConnectionSeatsPage() {
  const t = useTranslations("seats");
  const tSearch = useTranslations("search");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const paxParam = Number(searchParams.get("pax") || "0");
  const [togglingSeat, setTogglingSeat] = useState<string | null>(null);

  const {
    selectedConnection,
    activeConnectionLeg,
    leg1Seats,
    leg2Seats,
    passengerCount,
    softHoldHolderId,
    setActiveConnectionLeg,
    toggleConnectionSeat,
    setPassengerCount,
    ensureSoftHoldHolderId,
    startHoldTimer,
  } = useBookingStore();

  if (paxParam > 0 && paxParam !== passengerCount) {
    setPassengerCount(paxParam);
  }

  const holderId = softHoldHolderId || ensureSoftHoldHolderId();

  const leg =
    selectedConnection?.legs.find((l) => l.legSequence === activeConnectionLeg) ??
    selectedConnection?.legs[0];
  const tripId = leg?.tripId ?? null;
  const selectedSeats = activeConnectionLeg === 1 ? leg1Seats : leg2Seats;
  const targetPax = paxParam > 0 ? paxParam : passengerCount || 1;

  const {
    data: seatMap,
    isLoading,
    liveConnected,
    holdSeat,
    releaseSeat,
  } = useTripSeatsLive(tripId, Boolean(tripId), holderId);

  if (!selectedConnection || !leg) {
    redirect(`/${locale}/search`);
  }

  const leg1Ready = leg1Seats.length === targetPax;
  const leg2Ready = leg2Seats.length === targetPax;
  const canContinue = leg1Ready && leg2Ready && !togglingSeat;

  const handleToggleSeat = useCallback(
    async (seatNumber: string) => {
      if (!tripId || togglingSeat) return;
      const normalized = seatNumber.trim().toUpperCase();
      const current =
        activeConnectionLeg === 1
          ? useBookingStore.getState().leg1Seats
          : useBookingStore.getState().leg2Seats;
      const isSelected = current.includes(normalized);

      setTogglingSeat(normalized);
      try {
        if (isSelected) {
          await releaseSeat(normalized);
          toggleConnectionSeat(activeConnectionLeg, normalized);
          return;
        }

        // Displace oldest seat when at capacity (same FIFO as store).
        if (current.length >= targetPax && current[0]) {
          await releaseSeat(current[0]);
        }

        const result = await holdSeat(normalized);
        if (!result.ok) {
          toast.error(result.message ?? "Seat is no longer available");
          return;
        }
        toggleConnectionSeat(activeConnectionLeg, normalized);
        startHoldTimer(15);
      } finally {
        setTogglingSeat(null);
      }
    },
    [
      tripId,
      togglingSeat,
      activeConnectionLeg,
      targetPax,
      holdSeat,
      releaseSeat,
      toggleConnectionSeat,
      startHoldTimer,
    ]
  );

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-8">
      <button
        type="button"
        onClick={() => router.back()}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={16} />
        {tSearch("editSearch")}
      </button>

      <BookingStepper currentStep={2} connection canReachSeats />

      <h1 className="font-heading text-lg font-semibold text-foreground sm:text-xl">
        {t("title")}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {tSearch("connectionLabel")} · {selectedConnection.transferHub.city}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-border p-1">
        {CONNECTION_LEG_NUMBERS.map((legNum) => {
          const item = selectedConnection.legs.find(
            (l) => l.legSequence === legNum
          );
          const seats = legNum === 1 ? leg1Seats : leg2Seats;
          const ready = seats.length === targetPax;
          return (
            <button
              key={legNum}
              type="button"
              onClick={() => setActiveConnectionLeg(legNum)}
              className={cn(
                "rounded-lg px-3 py-2.5 text-left transition-colors",
                activeConnectionLeg === legNum
                  ? "bg-primary-500 text-white"
                  : "hover:bg-muted"
              )}
            >
              <div className="text-xs font-semibold">
                {tSearch("connectionLabel")} · {legNum}
              </div>
              <div className="mt-0.5 text-[11px] opacity-90">
                {item
                  ? `${formatTime(item.departureAt, locale)} · ${item.operatorName}`
                  : ""}
              </div>
              <div className="mt-1 text-[11px] font-medium">
                {ready
                  ? seats.join(", ")
                  : t("selectMore", {
                      remaining: Math.max(0, targetPax - seats.length),
                    })}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        {isLoading || !seatMap ? (
          <SeatMapSkeleton />
        ) : (
          <SeatMap
            seatMap={seatMap}
            selectedSeats={selectedSeats}
            onToggleSeat={handleToggleSeat}
            liveConnected={liveConnected}
          />
        )}
      </div>

      <div className="sticky bottom-4 mt-6 flex items-center justify-between gap-3 rounded-md border border-border bg-background p-4">
        <div>
          <div className="text-xs text-neutral-600 dark:text-neutral-400">
            {formatXAF(selectedConnection.grandTotalMinor)}
          </div>
          <div className="text-sm font-medium text-foreground">
            {leg1Ready && leg2Ready
              ? `${leg1Seats.join(", ")} → ${leg2Seats.join(", ")}`
              : t("selectMore", {
                  remaining:
                    Math.max(0, targetPax - leg1Seats.length) +
                    Math.max(0, targetPax - leg2Seats.length),
                })}
          </div>
        </div>
        <Button
          type="button"
          disabled={!canContinue}
          onClick={() => {
            if (!canContinue) return;
            startHoldTimer(15);
            router.push(`/${locale}/booking/connection/passengers`);
          }}
        >
          {t("continue")}
          {canContinue && <ArrowRight size={16} />}
        </Button>
      </div>
    </main>
  );
}
