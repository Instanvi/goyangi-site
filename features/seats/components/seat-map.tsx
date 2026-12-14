"use client";

import { useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { SteeringWheel, Check, X } from "@phosphor-icons/react";
import type { LayoutSeat, OnlineSeatMapResponse } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { LiveSeatMap } from "../types";

type SeatMapSource = LiveSeatMap | OnlineSeatMapResponse;

interface SeatMapProps {
  seatMap: SeatMapSource;
  selectedSeats: string[];
  onToggleSeat: (seatNumber: string) => void;
  liveConnected?: boolean;
}

function asLiveMap(seatMap: SeatMapSource): LiveSeatMap {
  return {
    tripId: seatMap.tripId,
    organizationId: seatMap.organizationId,
    priceMinor: seatMap.priceMinor,
    currency: seatMap.currency,
    seatsTotal: seatMap.seatsTotal,
    seatsBooked: seatMap.seatsBooked,
    seatsAvailable: seatMap.seatsAvailable,
    busClass: seatMap.busClass,
    occupiedSeats: seatMap.occupiedSeats ?? [],
    reservedSeats: seatMap.reservedSeats ?? [],
    leasedSeats: seatMap.leasedSeats ?? [],
    seatPrices: seatMap.seatPrices,
    layout: seatMap.layout,
    originStation: seatMap.originStation,
  };
}

export function SeatMap({
  seatMap: raw,
  selectedSeats,
  onToggleSeat,
  liveConnected = false,
}: SeatMapProps) {
  const t = useTranslations("seats");
  const prefersReducedMotion = useReducedMotion();
  const seatMap = asLiveMap(raw);

  const occupiedSet = new Set(seatMap.occupiedSeats);
  const reservedSet = new Set(seatMap.reservedSeats);
  const leasedSet = new Set(seatMap.leasedSeats);
  const layout = seatMap.layout;

  const renderSeatButton = (seat: LayoutSeat) => {
    if (seat.type === "driver") {
      return (
        <div
          key={`driver-${seat.row}-${seat.col}`}
          aria-label={t("driver")}
          className="flex h-11 w-full items-center justify-center rounded-xl bg-neutral-200/80 text-muted-foreground dark:bg-neutral-800"
        >
          <SteeringWheel size={18} weight="duotone" />
        </div>
      );
    }

    const isSelected = selectedSeats.includes(seat.number);
    const isOccupied = occupiedSet.has(seat.number);
    const isReserved = reservedSet.has(seat.number);
    const isLeased = leasedSet.has(seat.number);
    const isBlocked = isOccupied || isReserved || isLeased;

    const statusLabel = isSelected
      ? t("selected")
      : isReserved
        ? t("reserved")
        : isLeased
          ? t("leased")
          : isOccupied
            ? t("taken")
            : t("available");

    return (
      <motion.button
        key={seat.number}
        type="button"
        disabled={isBlocked}
        onClick={() => onToggleSeat(seat.number)}
        whileTap={
          prefersReducedMotion || isBlocked ? undefined : { scale: 0.92 }
        }
        animate={
          prefersReducedMotion ? undefined : { scale: isSelected ? 1.04 : 1 }
        }
        transition={{ duration: 0.16 }}
        aria-label={t("seatLabel", {
          number: seat.number,
          status: statusLabel,
        })}
        aria-pressed={isSelected}
        className={cn(
          "tabular-nums relative flex h-11 w-full flex-col items-center justify-center rounded-xl border-2 text-xs font-bold transition-colors",
          isSelected
            ? "border-primary-600 bg-primary-500 text-white shadow-sm"
            : isReserved
              ? "cursor-not-allowed border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
              : isLeased
                ? "cursor-not-allowed border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
                : isOccupied
                  ? "cursor-not-allowed border-transparent bg-neutral-200 text-neutral-400 dark:bg-neutral-800 dark:text-neutral-600"
                  : "border-border bg-card text-foreground hover:border-primary-400 hover:bg-primary-50/50 dark:hover:bg-primary-950/40"
        )}
      >
        <span>{seat.number}</span>
        {isSelected && <Check size={10} weight="bold" aria-hidden="true" />}
        {isBlocked && !isSelected && (
          <X size={10} weight="bold" aria-hidden="true" />
        )}
      </motion.button>
    );
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-center gap-4 border-b border-border pb-4 text-xs">
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <span className="h-5 w-5 rounded-md border-2 border-border bg-background" />
          {t("available")} ({seatMap.seatsAvailable})
        </span>
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-primary-500 text-white">
            <Check size={12} weight="bold" />
          </span>
          {t("selected")}
        </span>
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-neutral-200 text-neutral-500 dark:bg-neutral-800">
            <X size={12} weight="bold" />
          </span>
          {t("taken")} ({seatMap.seatsBooked})
        </span>
        <span className="inline-flex items-center gap-1.5 text-amber-700">
          <span className="h-5 w-5 rounded-md border border-amber-300 bg-amber-50" />
          {t("reserved")}
        </span>
        <span className="inline-flex items-center gap-1.5 text-sky-700">
          <span className="h-5 w-5 rounded-md border border-sky-300 bg-sky-50" />
          {t("leased")}
        </span>
        <span className="w-full text-center text-[11px] text-muted-foreground">
          {liveConnected ? t("liveOn") : t("liveOff")}
        </span>
      </div>

      <div className="mx-auto max-w-sm rounded-3xl border-2 border-border bg-neutral-50/70 p-4 dark:bg-neutral-900/50">
        <div className="mb-4 flex items-center justify-between border-b border-dashed border-border pb-3">
          <span className="rounded-lg bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
            {t("door")}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-200/80 px-2.5 py-1 text-xs font-semibold text-foreground dark:bg-neutral-800">
            <SteeringWheel size={16} weight="duotone" />
            {t("driver")}
          </span>
        </div>

        {layout ? (
          <div className="space-y-2.5">
            {Array.from({ length: layout.rows }, (_, idx) => {
              const rowNum = idx + 1;
              const rowSeatsByCol = new Map<number, LayoutSeat>();
              layout.seats
                .filter((s) => s.row === rowNum)
                .forEach((s) => rowSeatsByCol.set(s.col, s));

              return (
                <div
                  key={rowNum}
                  className="grid items-center gap-2"
                  style={{
                    gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: layout.columns }, (_, colIdx) => {
                    const colNum = colIdx + 1;
                    const seat = rowSeatsByCol.get(colNum);
                    if (!seat) {
                      return (
                        <div
                          key={`aisle-${rowNum}-${colNum}`}
                          className="text-center text-[10px] font-medium text-muted-foreground"
                        >
                          {rowNum}
                        </div>
                      );
                    }
                    return renderSeatButton(seat);
                  })}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: seatMap.seatsTotal }, (_, idx) =>
              renderSeatButton({
                number: String(idx + 1),
                row: Math.floor(idx / 4) + 1,
                col: (idx % 4) + 1,
                type: idx % 4 === 0 || idx % 4 === 3 ? "window" : "aisle",
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
