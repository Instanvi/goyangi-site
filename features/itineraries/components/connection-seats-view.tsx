"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { redirect, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  applyOptimisticSeatPatch,
  isHoldRefused,
  renewSeatHolds,
  SEAT_KEYS,
  useTripSeatsLive,
} from "@/features/seats/hooks/use-seats";
import { useConnectionFare } from "@/features/itineraries/hooks/use-connection-fare";
import type { LiveSeatMap } from "@/features/seats/types";
import { CONNECTION_LEG_NUMBERS } from "@/features/trips/constants";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { useSearchResultsHref } from "@/features/bookings/hooks/use-search-results-href";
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
  const queryClient = useQueryClient();
  const [isContinuing, startContinueTransition] = useTransition();
  const [isRenewing, setIsRenewing] = useState(false);
  const seatOpGenRef = useRef(new Map<string, number>());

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
  const searchHref = useSearchResultsHref({ connection: selectedConnection });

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

  const fare = useConnectionFare(
    selectedConnection,
    leg1Seats,
    leg2Seats,
    targetPax
  );

  if (!selectedConnection || !leg) {
    redirect(searchHref);
  }

  const leg1Ready = leg1Seats.length === targetPax;
  const leg2Ready = leg2Seats.length === targetPax;
  const canContinue = leg1Ready && leg2Ready;

  const patchSeatOptimistic = useCallback(
    (seat: string, action: "hold" | "release") => {
      if (!tripId) return;
      queryClient.setQueryData<LiveSeatMap>(SEAT_KEYS.map(tripId), (current) =>
        current ? applyOptimisticSeatPatch(current, seat, action) : current
      );
    },
    [queryClient, tripId]
  );

  const bumpSeatGen = useCallback((seat: string) => {
    const next = (seatOpGenRef.current.get(seat) ?? 0) + 1;
    seatOpGenRef.current.set(seat, next);
    return next;
  }, []);

  const handleToggleSeat = useCallback(
    (seatNumber: string) => {
      if (!tripId) return;
      const normalized = seatNumber.trim().toUpperCase();
      const current =
        activeConnectionLeg === 1
          ? useBookingStore.getState().leg1Seats
          : useBookingStore.getState().leg2Seats;
      const isSelected = current.includes(normalized);
      const gen = bumpSeatGen(normalized);

      if (isSelected) {
        toggleConnectionSeat(activeConnectionLeg, normalized);
        patchSeatOptimistic(normalized, "release");
        void releaseSeat(normalized).then((result) => {
          if (seatOpGenRef.current.get(normalized) !== gen) return;
          if (!result.ok && result.code !== "timeout") {
            toggleConnectionSeat(activeConnectionLeg, normalized);
            patchSeatOptimistic(normalized, "hold");
            toast.error(t("releaseFailed"));
          }
        });
        return;
      }

      if (current.length >= targetPax && current[0]) {
        const displace = current[0];
        const displaceGen = bumpSeatGen(displace);
        patchSeatOptimistic(displace, "release");
        void releaseSeat(displace).then((result) => {
          if (seatOpGenRef.current.get(displace) !== displaceGen) return;
          if (!result.ok) {
            patchSeatOptimistic(displace, "hold");
          }
        });
      }

      toggleConnectionSeat(activeConnectionLeg, normalized);
      patchSeatOptimistic(normalized, "hold");
      startHoldTimer();

      void holdSeat(normalized).then((result) => {
        if (seatOpGenRef.current.get(normalized) !== gen) return;
        if (isHoldRefused(result)) {
          toggleConnectionSeat(activeConnectionLeg, normalized);
          patchSeatOptimistic(normalized, "release");
          toast.error(t("seatGone"));
        }
      });
    },
    [
      tripId,
      activeConnectionLeg,
      targetPax,
      bumpSeatGen,
      holdSeat,
      releaseSeat,
      toggleConnectionSeat,
      patchSeatOptimistic,
      startHoldTimer,
      t,
    ]
  );

  const handleContinue = async () => {
    if (!canContinue || isContinuing || isRenewing) return;
    const seats = selectedConnection.legs.flatMap((item) =>
      (item.legSequence === 1 ? leg1Seats : leg2Seats).map((seatNumber) => ({
        seatNumber,
        tripId: item.tripId,
      }))
    );
    setIsRenewing(true);
    const lost = await renewSeatHolds(seats, holdSeat);
    setIsRenewing(false);
    if (lost.length > 0) {
      toast.error(t("seatGone"));
      return;
    }
    startHoldTimer();
    startContinueTransition(() => {
      router.push(`/${locale}/booking/connection/passengers`);
    });
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-8">
      <Link
        href={searchHref}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={16} />
        {t("backToResults")}
      </Link>

      <BookingStepper currentStep={2} connection canReachSeats searchHref={searchHref} />

      <h1 className="font-heading text-lg font-medium text-foreground sm:text-xl">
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
              <div className="text-xs font-medium">
                {tSearch("legLabel", { number: legNum })}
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
            {formatXAF(fare.bookMinor, locale)}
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
          disabled={!canContinue || isContinuing || isRenewing}
          aria-busy={isContinuing}
          onClick={() => {
            void handleContinue();
          }}
        >
          {t("continue")}
          {canContinue && <ArrowRight size={16} />}
        </Button>
      </div>
    </main>
  );
}
