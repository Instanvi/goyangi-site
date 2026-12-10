"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  CaretDown,
  Star,
  Snowflake,
  WifiHigh,
  PlugCharging,
  Toilet,
  Coffee,
  Armchair,
  MapPin,
  SuitcaseRolling,
  ShieldCheck,
} from "@phosphor-icons/react";
import type { Amenity, Trip } from "@/lib/types";
import { cn, formatDuration, formatXAF } from "@/lib/utils";

interface TripCardProps {
  trip: Trip;
  isCheapest?: boolean;
  isFastest?: boolean;
  onSelect: (trip: Trip) => void;
}

const AMENITY_META: Record<
  Amenity,
  { label: string; icon: React.ComponentType<{ size?: number; weight?: "regular" | "fill" | "duotone" }> }
> = {
  ac: { label: "AC", icon: Snowflake },
  wifi: { label: "Wi-Fi", icon: WifiHigh },
  usb: { label: "USB", icon: PlugCharging },
  toilet: { label: "Toilet", icon: Toilet },
  snacks: { label: "Snacks", icon: Coffee },
  reclining: { label: "Reclining", icon: Armchair },
};

export function TripCard({
  trip,
  isCheapest = false,
  isFastest = false,
  onSelect,
}: TripCardProps) {
  const t = useTranslations("search");
  const locale = useLocale();
  const prefersReducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);

  const isLowSeats = trip.seatsLeft > 0 && trip.seatsLeft <= 5;
  const isSoldOut = trip.seatsLeft === 0;

  return (
    <motion.article
      layout={!prefersReducedMotion}
      transition={{ duration: 0.22 }}
      className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-shadow hover:shadow-md"
    >
      <div className="p-4 sm:p-5">
        {/* Top row: Operator + Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white"
              style={{ backgroundColor: trip.operator.accentColor }}
            >
              {trip.operator.shortName}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-foreground">
                  {trip.operator.name}
                </span>
                <span
                  className={cn(
                    "rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide",
                    trip.busClass === "VIP"
                      ? "bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-300"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {trip.busClass}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                <Star size={12} weight="fill" className="text-amber-500" />
                <span className="tabular-nums font-semibold text-foreground">
                  {trip.operator.rating}
                </span>
                <span>({trip.operator.reviewCount})</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isCheapest && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {t("cheapestBadge")}
              </span>
            )}
            {isFastest && (
              <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-600 dark:bg-primary-950/60 dark:text-primary-300">
                {t("fastestBadge")}
              </span>
            )}
          </div>
        </div>

        {/* Middle row: Timeline + Price & CTA */}
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Departure -> Arrival */}
          <div className="flex flex-1 items-center gap-3 sm:gap-5">
            <div className="min-w-[64px]">
              <div className="tabular-nums font-heading text-xl font-extrabold text-foreground">
                {trip.departureTime}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                {trip.boardingPoint}
              </div>
            </div>

            <div className="flex flex-1 flex-col items-center">
              <span className="tabular-nums text-xs font-medium text-muted-foreground">
                {formatDuration(trip.durationMinutes, locale)}
              </span>
              <div className="relative my-1.5 flex w-full items-center">
                <span className="h-2 w-2 rounded-full border-2 border-primary-500 bg-background" />
                <span className="h-[2px] flex-1 bg-border" />
                <span className="h-2 w-2 rounded-full bg-primary-500" />
              </div>
              <span className="text-[11px] text-muted-foreground">
                {trip.stops.length <= 2
                  ? t("direct")
                  : t("stopsCount", { count: trip.stops.length - 2 })}
              </span>
            </div>

            <div className="min-w-[64px] text-right">
              <div className="tabular-nums font-heading text-xl font-extrabold text-foreground">
                {trip.arrivalTime}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                {trip.dropoffPoint}
              </div>
            </div>
          </div>

          {/* Price + Select */}
          <div className="flex items-center justify-between gap-4 border-t border-border pt-3 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <div className="text-left sm:text-right">
              <div className="tabular-nums font-heading text-xl font-extrabold text-foreground">
                {formatXAF(trip.priceXAF, locale)}
              </div>
              <div
                className={cn(
                  "text-xs font-medium",
                  isSoldOut
                    ? "text-red-600 dark:text-red-400"
                    : isLowSeats
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-muted-foreground"
                )}
              >
                {isSoldOut
                  ? t("soldOut")
                  : isLowSeats
                  ? t("fewSeats", { count: trip.seatsLeft })
                  : t("seatsLeft", { count: trip.seatsLeft })}
              </div>
            </div>

            <button
              type="button"
              disabled={isSoldOut}
              onClick={() => onSelect(trip)}
              className="inline-flex min-h-[44px] min-w-[110px] items-center justify-center rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-600 active:scale-[0.98] disabled:opacity-40"
            >
              {t("selectTrip")}
            </button>
          </div>
        </div>

        {/* Footer row: Amenities + Expand Toggle */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-2">
            {trip.amenities.map((a) => {
              const meta = AMENITY_META[a];
              if (!meta) return null;
              const Icon = meta.icon;
              return (
                <span
                  key={a}
                  className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-xs text-muted-foreground"
                >
                  <Icon size={13} weight="regular" />
                  <span>{meta.label}</span>
                </span>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
          >
            <span>{expanded ? t("hideDetails") : t("details")}</span>
            <CaretDown
              size={14}
              weight="bold"
              className={cn("transition-transform", expanded && "rotate-180")}
            />
          </button>
        </div>
      </div>

      {/* Expandable Details */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="border-t border-border bg-neutral-50/80 p-4 dark:bg-neutral-900/50 sm:p-5"
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Stops */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {t("stops")}
                </h4>
                <ol className="mt-3 space-y-2.5">
                  {trip.stops.map((stop, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <span className="tabular-nums w-12 shrink-0 font-semibold text-foreground">
                        {stop.time}
                      </span>
                      <MapPin
                        size={16}
                        weight={stop.type === "stop" ? "regular" : "fill"}
                        className="mt-0.5 shrink-0 text-primary-500"
                      />
                      <span className="text-foreground">{stop.station}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Policies & Bus Model */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {t("policies")}
                </h4>
                <div className="flex items-start gap-2.5 text-sm text-foreground">
                  <SuitcaseRolling size={18} className="mt-0.5 shrink-0 text-primary-500" />
                  <span>{trip.luggagePolicy}</span>
                </div>
                <div className="flex items-start gap-2.5 text-sm text-foreground">
                  <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />
                  <span>{trip.cancellationPolicy}</span>
                </div>
                <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{trip.busModel}</span> ·{" "}
                  {trip.layoutType} seating layout
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
