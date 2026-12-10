"use client";

import { useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { SteeringWheel, Check, X } from "@phosphor-icons/react";
import type { LayoutSeat, OnlineSeatMapResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SeatMapProps {
  seatMap: OnlineSeatMapResponse;
  selectedSeats: string[];
  onToggleSeat: (seatNumber: string) => void;
}

export function SeatMap({
  seatMap,
  selectedSeats,
  onToggleSeat,
}: SeatMapProps) {
  const t = useTranslations("seats");
  const prefersReducedMotion = useReducedMotion();

  const occupiedSet = new Set(seatMap.occupiedSeats);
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
    const isTaken = occupiedSet.has(seat.number);
    const disabled = isTaken;

    const statusLabel = isSelected
      ? t("selected")
      : isTaken
      ? t("taken")
      : t("available");

    return (
      <motion.button
        key={seat.number}
        type="button"
        disabled={disabled}
        onClick={() => onToggleSeat(seat.number)}
        whileTap={prefersReducedMotion || disabled ? undefined : { scale: 0.92 }}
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
            : isTaken
            ? "cursor-not-allowed border-transparent bg-neutral-200 text-neutral-400 dark:bg-neutral-800 dark:text-neutral-600"
            : "border-border bg-card text-foreground hover:border-primary-400 hover:bg-primary-50/50 dark:hover:bg-primary-950/40"
        )}
      >
        <span>{seat.number}</span>
        {isSelected && <Check size={10} weight="bold" aria-hidden="true" />}
        {isTaken && <X size={10} weight="bold" aria-hidden="true" />}
      </motion.button>
    );
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6">
      {/* Legend */}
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
      </div>

      {/* Bus Shell */}
      <div className="mx-auto max-w-sm rounded-3xl border-2 border-border bg-neutral-50/70 p-4 dark:bg-neutral-900/50">
        {/* Front of bus: Driver & Entry */}
        <div className="mb-4 flex items-center justify-between border-b border-dashed border-border pb-3">
          <span className="rounded-lg bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
            {t("door")}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-200/80 px-2.5 py-1 text-xs font-semibold text-foreground dark:bg-neutral-800">
            <SteeringWheel size={16} weight="duotone" />
            {t("driver")}
          </span>
        </div>

        {/* Dynamic layout grid or graceful fallback when layout === null */}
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
