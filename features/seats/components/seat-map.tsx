"use client";

import { useMemo, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { SteeringWheel, Check } from "@phosphor-icons/react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { LayoutSeat, OnlineSeatMapResponse } from "@/lib/types";
import { cn, formatXAF } from "@/lib/utils";
import type { LiveSeatMap } from "../types";

type SeatMapSource = LiveSeatMap | OnlineSeatMapResponse;

interface SeatMapProps {
  seatMap: SeatMapSource;
  selectedSeats: string[];
  onToggleSeat: (seatNumber: string) => void;
  liveConnected?: boolean;
}

function normalizeCategory(raw?: string | null): string {
  const v = (raw ?? "standard").trim().toLowerCase();
  if (v === "driver") return "standard";
  return v || "standard";
}

function categoryLabel(cat: string): string {
  return cat
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** Split left/right of the aisle for common Cameroon coach layouts. */
function aisleAfterColumn(columns: number): number {
  if (columns <= 2) return 1;
  if (columns === 3) return 1;
  if (columns === 4) return 2; // 2×2 VIP
  if (columns === 5) return 2; // 2×3 Standard
  return Math.floor(columns / 2);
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
    ticketCategories: seatMap.ticketCategories,
    layout: seatMap.layout,
    originStation: seatMap.originStation,
  };
}

function SeatGlyph({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <span
      className={cn(
        "relative flex h-9 w-9 flex-col overflow-hidden rounded-t-md rounded-b-sm sm:h-10 sm:w-10",
        className
      )}
    >
      <span className="flex flex-1 items-center justify-center px-0.5 text-[10px] font-medium leading-none sm:text-[11px]">
        {children}
      </span>
      {/* Cushion lip — top-down seat silhouette */}
      <span
        aria-hidden="true"
        className="mx-0.5 mb-0.5 h-1.5 rounded-sm bg-black/20"
      />
    </span>
  );
}

export function SeatMap({
  seatMap: raw,
  selectedSeats,
  onToggleSeat,
  liveConnected = false,
}: SeatMapProps) {
  const t = useTranslations("seats");
  const locale = useLocale();
  const prefersReducedMotion = useReducedMotion();
  const seatMap = asLiveMap(raw);

  const occupiedSet = new Set(seatMap.occupiedSeats);
  const reservedSet = new Set(seatMap.reservedSeats);
  const leasedSet = new Set(seatMap.leasedSeats);
  const layout = seatMap.layout;
  const basePrice = seatMap.priceMinor;

  const columns = layout?.columns ?? 4;
  const aisleAfter = aisleAfterColumn(columns);

  const categoriesOnMap = useMemo(() => {
    const found = new Set<string>();
    if (layout?.seats) {
      for (const s of layout.seats) {
        if (s.type === "driver") continue;
        const fromPrice = seatMap.seatPrices?.[s.number.trim().toUpperCase()]
          ?.seatCategory;
        found.add(normalizeCategory(fromPrice ?? s.type));
      }
    } else if (seatMap.seatPrices) {
      for (const info of Object.values(seatMap.seatPrices)) {
        found.add(normalizeCategory(info.seatCategory));
      }
    }
    return Array.from(found).sort();
  }, [layout, seatMap.seatPrices]);

  const seatCategoryFor = (seat: LayoutSeat) => {
    const priced =
      seatMap.seatPrices?.[seat.number.trim().toUpperCase()]?.seatCategory;
    return normalizeCategory(priced ?? seat.type);
  };

  const seatPriceFor = (seat: LayoutSeat) =>
    seatMap.seatPrices?.[seat.number.trim().toUpperCase()]?.priceMinor;

  const renderSeatButton = (seat: LayoutSeat) => {
    if (seat.type === "driver") {
      return (
        <div
          key={`driver-${seat.row}-${seat.col}`}
          aria-label={t("driver")}
          className="flex h-9 w-9 items-center justify-center text-muted-foreground sm:h-10 sm:w-10"
        >
          <SteeringWheel size={22} weight="regular" />
        </div>
      );
    }

    const isSelected = selectedSeats.includes(seat.number);
    const isOccupied = occupiedSet.has(seat.number);
    const isReserved = reservedSet.has(seat.number);
    const isLeased = leasedSet.has(seat.number);
    // Own hold appears in reservedSeats — keep selected seats clickable so the user can change them.
    const isBlocked =
      !isSelected && (isOccupied || isReserved || isLeased);
    const category = seatCategoryFor(seat);
    const priceMinor = seatPriceFor(seat);
    const showPrice =
      typeof priceMinor === "number" &&
      priceMinor > 0 &&
      priceMinor !== basePrice;

    const statusLabel = isSelected
      ? t("selected")
      : isReserved
        ? t("reserved")
        : isLeased
          ? t("leased")
          : isOccupied
            ? t("taken")
            : t("available");

    const tip = showPrice
      ? `${seat.number} · ${categoryLabel(category)} · ${formatXAF(priceMinor, locale)}`
      : `${seat.number} · ${categoryLabel(category)}`;

    return (
      <Tooltip key={seat.number}>
        <TooltipTrigger asChild>
          {/* Wrapper so disabled seats still receive hover for the tooltip */}
          <span className="inline-flex shrink-0">
            <motion.button
              type="button"
              disabled={isBlocked}
              onClick={() => onToggleSeat(seat.number)}
              whileTap={
                prefersReducedMotion || isBlocked ? undefined : { scale: 0.92 }
              }
              animate={
                prefersReducedMotion
                  ? undefined
                  : { scale: isSelected ? 1.05 : 1 }
              }
              transition={{ duration: 0.16 }}
              aria-label={t("seatLabel", {
                number: seat.number,
                status: statusLabel,
              })}
              aria-pressed={isSelected}
              className="shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
            >
              <SeatGlyph
                className={cn(
                  "transition-colors",
                  isSelected
                    ? "bg-primary-500 text-white shadow-sm [&_span:last-child]:bg-black/25"
                    : isReserved
                      ? "cursor-not-allowed bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"
                      : isLeased
                        ? "cursor-not-allowed bg-sky-200 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200"
                        : isOccupied
                          ? "cursor-not-allowed bg-neutral-300 text-neutral-500 dark:bg-neutral-700 dark:text-neutral-500"
                          : "bg-sky-500 text-white hover:bg-sky-600 [&_span:last-child]:bg-sky-800/40"
                )}
              >
                {isSelected ? (
                  <Check size={14} weight="bold" aria-hidden="true" />
                ) : (
                  seat.number
                )}
              </SeatGlyph>
            </motion.button>
          </span>
        </TooltipTrigger>
        <TooltipContent side="top">{tip}</TooltipContent>
      </Tooltip>
    );
  };

  const renderRow = (rowNum: number, rowSeatsByCol: Map<number, LayoutSeat>) => {
    const leftCols = Array.from({ length: aisleAfter }, (_, i) => i + 1);
    const rightCols = Array.from(
      { length: columns - aisleAfter },
      (_, i) => aisleAfter + i + 1
    );

    const cell = (colNum: number) => {
      const seat = rowSeatsByCol.get(colNum);
      if (!seat) {
        return (
          <div
            key={`empty-${rowNum}-${colNum}`}
            className="h-9 w-9 sm:h-10 sm:w-10"
            aria-hidden="true"
          />
        );
      }
      return renderSeatButton(seat);
    };

    return (
      <div
        key={rowNum}
        className="flex items-center justify-center gap-2 sm:gap-2.5"
      >
        <div className="flex items-center gap-1.5 sm:gap-2">
          {leftCols.map(cell)}
        </div>
        <div
          className="flex w-5 shrink-0 items-center justify-center sm:w-6"
          aria-hidden="true"
        >
          <span className="text-[9px] font-medium tabular-nums text-neutral-400">
            {rowNum}
          </span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {rightCols.map(cell)}
        </div>
      </div>
    );
  };

  return (
    <TooltipProvider delayDuration={200}>
    <div>
      {/* Legend — seat categories first, then occupancy status */}
      <div className="mb-5 space-y-3 text-xs">
        {categoriesOnMap.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-muted-foreground">
            {categoriesOnMap.map((cat) => (
              <span key={cat} className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-neutral-400" />
                {categoryLabel(cat)}
              </span>
            ))}
          </div>
        )}

        <div
          className={cn(
            "flex flex-wrap items-center justify-center gap-x-5 gap-y-2",
            categoriesOnMap.length > 0 && "border-t border-border pt-3"
          )}
        >
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <SeatGlyph className="h-5 w-5 bg-sky-500 [&_span:last-child]:h-1" />
            {t("available")} ({seatMap.seatsAvailable})
          </span>
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <SeatGlyph className="h-5 w-5 bg-primary-500 text-white [&_span:last-child]:h-1">
              <Check size={9} weight="bold" />
            </SeatGlyph>
            {t("selected")}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <SeatGlyph className="h-5 w-5 bg-neutral-300 dark:bg-neutral-700 [&_span:last-child]:h-1" />
            {t("taken")} ({seatMap.seatsBooked})
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-700">
            <SeatGlyph className="h-5 w-5 bg-amber-200 dark:bg-amber-900/50 [&_span:last-child]:h-1" />
            {t("reserved")}
          </span>
          <span className="inline-flex items-center gap-1.5 text-sky-700">
            <SeatGlyph className="h-5 w-5 bg-sky-200 dark:bg-sky-900/50 [&_span:last-child]:h-1" />
            {t("leased")}
          </span>
        </div>

        <p
          className={cn(
            "text-center text-[11px] font-medium",
            liveConnected
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-amber-700 dark:text-amber-400"
          )}
        >
          {liveConnected ? t("liveOn") : t("liveOff")}
        </p>
      </div>

      {/* Bus body */}
      <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[320px]">
        {/* Side mirrors */}
        <div
          aria-hidden="true"
          className="absolute -left-3 top-10 h-3 w-4 rounded-l-md bg-neutral-700 sm:-left-4 sm:h-3.5 sm:w-5 dark:bg-neutral-500"
        />
        <div
          aria-hidden="true"
          className="absolute -right-3 top-10 h-3 w-4 rounded-r-md bg-neutral-700 sm:-right-4 sm:h-3.5 sm:w-5 dark:bg-neutral-500"
        />

        {/* Wheels */}
        <div
          aria-hidden="true"
          className="absolute -left-1.5 top-24 h-10 w-2 rounded-sm bg-neutral-800 sm:top-28 sm:h-12 dark:bg-neutral-600"
        />
        <div
          aria-hidden="true"
          className="absolute -right-1.5 top-24 h-10 w-2 rounded-sm bg-neutral-800 sm:top-28 sm:h-12 dark:bg-neutral-600"
        />
        <div
          aria-hidden="true"
          className="absolute -left-1.5 bottom-16 h-10 w-2 rounded-sm bg-neutral-800 sm:bottom-20 sm:h-12 dark:bg-neutral-600"
        />
        <div
          aria-hidden="true"
          className="absolute -right-1.5 bottom-16 h-10 w-2 rounded-sm bg-neutral-800 sm:bottom-20 sm:h-12 dark:bg-neutral-600"
        />

        <div className="relative overflow-hidden rounded-[1.75rem] border-2 border-neutral-400 bg-neutral-100 px-3 pb-5 pt-4 sm:rounded-[2rem] sm:px-4 dark:border-neutral-600 dark:bg-neutral-900/80">
          {/* Front cabin */}
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-dashed border-neutral-300 pb-3 dark:border-neutral-700">
            <span className="rounded-full bg-primary-50 px-3 py-1 text-[11px] font-medium text-primary-700 dark:bg-primary-950/60 dark:text-primary-300">
              {t("door")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-200/90 px-3 py-1 text-[11px] font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
              <SteeringWheel size={14} weight="regular" aria-hidden="true" />
              {t("driver")}
            </span>
          </div>

          {/* Aisle strip behind seats */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-1 left-1/2 w-5 -translate-x-1/2 rounded-sm bg-neutral-200/80 sm:w-6 dark:bg-neutral-800/80"
            />

            {layout ? (
              <div className="relative z-[1] space-y-2 sm:space-y-2.5">
                {Array.from({ length: layout.rows }, (_, idx) => {
                  const rowNum = idx + 1;
                  const rowSeatsByCol = new Map<number, LayoutSeat>();
                  layout.seats
                    .filter((s) => s.row === rowNum)
                    .forEach((s) => rowSeatsByCol.set(s.col, s));
                  return renderRow(rowNum, rowSeatsByCol);
                })}
              </div>
            ) : (
              <div className="relative z-[1] space-y-2 sm:space-y-2.5">
                {Array.from(
                  { length: Math.ceil(seatMap.seatsTotal / columns) },
                  (_, rowIdx) => {
                    const rowNum = rowIdx + 1;
                    const rowSeatsByCol = new Map<number, LayoutSeat>();
                    for (let col = 1; col <= columns; col++) {
                      const idx = rowIdx * columns + (col - 1);
                      if (idx >= seatMap.seatsTotal) break;
                      rowSeatsByCol.set(col, {
                        number: String(idx + 1),
                        row: rowNum,
                        col,
                        type:
                          col === 1 || col === columns ? "window" : "aisle",
                      });
                    }
                    return renderRow(rowNum, rowSeatsByCol);
                  }
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </TooltipProvider>
  );
}
