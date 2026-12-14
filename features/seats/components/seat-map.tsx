"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { SteeringWheel, Check, X } from "@phosphor-icons/react";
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

/** Border colors for org seat categories on the map (not bus class). */
const SEAT_CATEGORY_STYLE: Record<string, string> = {
  standard: "border-neutral-300 dark:border-neutral-600",
  window: "border-sky-500",
  aisle: "border-emerald-500",
  middle: "border-neutral-400",
  vip: "border-primary-500",
  front: "border-violet-500",
  extra_legroom: "border-amber-500",
};

const SEAT_CATEGORY_SWATCH: Record<string, string> = {
  standard: "border-neutral-300",
  window: "border-sky-500",
  aisle: "border-emerald-500",
  middle: "border-neutral-400",
  vip: "border-primary-500",
  front: "border-violet-500",
  extra_legroom: "border-amber-500",
};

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
          className="flex aspect-square w-full items-center justify-center rounded-sm bg-neutral-200/80 text-muted-foreground dark:bg-neutral-800"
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
        title={
          showPrice
            ? `${seat.number} · ${categoryLabel(category)} · ${formatXAF(priceMinor, locale)}`
            : `${seat.number} · ${categoryLabel(category)}`
        }
        aria-label={t("seatLabel", {
          number: seat.number,
          status: statusLabel,
        })}
        aria-pressed={isSelected}
        className={cn(
          "tabular-nums relative flex aspect-square w-full flex-col items-center justify-center gap-0.5 rounded-sm border-2 text-[11px] font-medium leading-none transition-colors sm:text-xs",
          isSelected
            ? "border-primary-600 bg-primary-500 text-white"
            : isReserved
              ? "cursor-not-allowed border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
              : isLeased
                ? "cursor-not-allowed border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
                : isOccupied
                  ? "cursor-not-allowed border-transparent bg-neutral-200 text-neutral-400 dark:bg-neutral-800 dark:text-neutral-600"
                  : cn(
                      "bg-card text-foreground hover:bg-muted/50",
                      SEAT_CATEGORY_STYLE[category] ??
                        "border-border hover:border-primary-400"
                    )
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
    <div>
      <div className="mb-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <span className="h-4 w-4 rounded-sm border border-border bg-card" />
            {t("available")} ({seatMap.seatsAvailable})
          </span>
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <span className="flex h-4 w-4 items-center justify-center rounded-sm bg-primary-500 text-white">
              <Check size={10} weight="bold" />
            </span>
            {t("selected")}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="flex h-4 w-4 items-center justify-center rounded-sm bg-neutral-200 text-neutral-500 dark:bg-neutral-800">
              <X size={10} weight="bold" />
            </span>
            {t("taken")} ({seatMap.seatsBooked})
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-700">
            <span className="h-4 w-4 rounded-sm border border-amber-300 bg-amber-50" />
            {t("reserved")}
          </span>
          <span className="inline-flex items-center gap-1.5 text-sky-700">
            <span className="h-4 w-4 rounded-sm border border-sky-300 bg-sky-50" />
            {t("leased")}
          </span>
        </div>

        {categoriesOnMap.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-border pt-3">
            {categoriesOnMap.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 text-foreground"
              >
                <span
                  className={cn(
                    "h-4 w-4 rounded-sm border-2 bg-card",
                    SEAT_CATEGORY_SWATCH[cat] ?? "border-border"
                  )}
                />
                {categoryLabel(cat)}
              </span>
            ))}
          </div>
        )}

        <p className="text-center text-[11px] text-muted-foreground">
          {liveConnected ? t("liveOn") : t("liveOff")}
        </p>
      </div>

      <div className="mx-auto max-w-[280px] rounded-md border border-border bg-muted/20 p-4 sm:max-w-xs">
        <div className="mb-4 flex items-center justify-between border-b border-dashed border-border pb-3">
          <span className="rounded-sm bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
            {t("door")}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-neutral-200/80 px-2.5 py-1 text-xs font-medium text-foreground dark:bg-neutral-800">
            <SteeringWheel size={16} weight="duotone" />
            {t("driver")}
          </span>
        </div>

        {layout ? (
          <div className="space-y-2">
            {Array.from({ length: layout.rows }, (_, idx) => {
              const rowNum = idx + 1;
              const rowSeatsByCol = new Map<number, LayoutSeat>();
              layout.seats
                .filter((s) => s.row === rowNum)
                .forEach((s) => rowSeatsByCol.set(s.col, s));

              return (
                <div
                  key={rowNum}
                  className="grid items-center gap-1.5"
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
                          className="flex aspect-square w-full items-center justify-center text-[10px] font-medium text-muted-foreground/70"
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
          <div className="grid grid-cols-4 gap-1.5">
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
