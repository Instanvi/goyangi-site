"use client";

import dynamic from "next/dynamic";
import { redirect, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { useTripSeatsLive } from "@/features/seats/hooks/use-seats";
import { CONNECTION_LEG_NUMBERS } from "@/features/trips/constants";
import { Button } from "@/components/ui/button";
import { useBookingStore } from "@/store/booking";
import { cn, formatTime, formatXAF } from "@/lib/utils";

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

export default function ConnectionSeatsPage() {
  const t = useTranslations("seats");
  const tSearch = useTranslations("search");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const paxParam = Number(searchParams.get("pax") || "0");

  const {
    selectedConnection,
    activeConnectionLeg,
    leg1Seats,
    leg2Seats,
    passengerCount,
    checkoutMode,
    setActiveConnectionLeg,
    toggleConnectionSeat,
    setPassengerCount,
    setCheckoutMode,
    startHoldTimer,
  } = useBookingStore();

  if (paxParam > 0 && paxParam !== passengerCount) {
    setPassengerCount(paxParam);
  }

  const leg =
    selectedConnection?.legs.find((l) => l.legSequence === activeConnectionLeg) ??
    selectedConnection?.legs[0];
  const tripId = leg?.tripId ?? null;
  const selectedSeats = activeConnectionLeg === 1 ? leg1Seats : leg2Seats;
  const targetPax = paxParam > 0 ? paxParam : passengerCount || 1;

  const { data: seatMap, isLoading, liveConnected } = useTripSeatsLive(
    tripId,
    Boolean(tripId)
  );

  if (!selectedConnection || !leg) {
    redirect(`/${locale}/search`);
  }

  const leg1Ready = leg1Seats.length === targetPax;
  const leg2Ready = leg2Seats.length === targetPax;
  const canContinue = leg1Ready && leg2Ready;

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

      <h1 className="font-heading text-xl font-bold text-foreground">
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
          <div className="h-[460px] animate-pulse rounded-2xl border border-border bg-muted/60" />
        ) : (
          <SeatMap
            seatMap={seatMap}
            selectedSeats={selectedSeats}
            onToggleSeat={(seat: string) =>
              toggleConnectionSeat(activeConnectionLeg, seat)
            }
            liveConnected={liveConnected}
          />
        )}
      </div>

      <div className="sticky bottom-4 mt-6 space-y-3 rounded-2xl border border-border bg-card p-4 shadow-lg">
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-border p-1">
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
        <p className="text-[11px] leading-snug text-primary-900/55 dark:text-primary-100/55">
          {checkoutMode === "book" ? t("modeHintPay") : t("modeHintHold")}
        </p>
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-primary-900/60 dark:text-primary-100/60">
              {formatXAF(selectedConnection.grandTotalMinor)}
            </div>
            <div className="text-sm font-semibold text-foreground">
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
              router.push(`/${locale}/booking/connection/checkout`);
            }}
          >
            {canContinue
              ? checkoutMode === "book"
                ? t("continuePay")
                : t("continueHold")
              : t("continue")}
            <ArrowRight size={16} />
          </Button>
        </div>
      </div>
    </main>
  );
}
