"use client";

import { useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { SteeringWheel, Check, X, LockSimple } from "@phosphor-icons/react";
import type { Seat } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SeatMapProps {
  seats: Seat[];
  layoutType: "2x2" | "2x3";
  selectedSeats: string[];
  onToggleSeat: (seatNumber: string) => void;
}

export function SeatMap({
  seats,
  layoutType,
  selectedSeats,
  onToggleSeat,
}: SeatMapProps) {
  const t = useTranslations("seats");
  const prefersReducedMotion = useReducedMotion();

  const rows = Array.from(new Set(seats.map((s) => s.row))).sort((a, b) => a - b);
  const gridCols = layoutType === "2x2" ? "grid-cols-5" : "grid-cols-6";

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6">
      {/* Legend */}
      <div className="mb-5 flex flex-wrap items-center justify-center gap-4 border-b border-border pb-4 text-xs">
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <span className="h-5 w-5 rounded-md border-2 border-border bg-background" />
          {t("available")}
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
          {t("taken")}
        </span>
        <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
            <LockSimple size={12} weight="bold" />
          </span>
          {t("reserved")}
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

        {/* Rows */}
        <div className="space-y-2.5">
          {rows.map((rowNum) => {
            const rowSeats = seats.filter((s) => s.row === rowNum);
            const leftSeats = rowSeats.filter((s) => s.col < 2);
            const rightSeats = rowSeats.filter((s) => s.col > 2);

            const renderSeat = (seat: Seat) => {
              const isSelected = selectedSeats.includes(seat.number);
              const isTaken = seat.status === "taken";
              const isReserved = seat.status === "reserved";
              const disabled = isTaken || isReserved;

              const statusLabel = isSelected
                ? t("selected")
                : isTaken
                ? t("taken")
                : isReserved
                ? t("reserved")
                : t("available");

              return (
                <motion.button
                  key={seat.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggleSeat(seat.number)}
                  whileTap={prefersReducedMotion || disabled ? undefined : { scale: 0.92 }}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { scale: isSelected ? 1.04 : 1 }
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
                      : isReserved
                      ? "cursor-not-allowed border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                      : "border-border bg-card text-foreground hover:border-primary-400 hover:bg-primary-50/50 dark:hover:bg-primary-950/40"
                  )}
                >
                  <span>{seat.number}</span>
                  {isSelected && (
                    <Check size={10} weight="bold" aria-hidden="true" />
                  )}
                  {isTaken && <X size={10} weight="bold" aria-hidden="true" />}
                  {isReserved && (
                    <LockSimple size={10} weight="bold" aria-hidden="true" />
                  )}
                </motion.button>
              );
            };

            return (
              <div key={rowNum} className={cn("grid items-center gap-2", gridCols)}>
                {leftSeats.map(renderSeat)}
                <div className="text-center text-[10px] font-medium text-muted-foreground">
                  {rowNum}
                </div>
                {rightSeats.map(renderSeat)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
