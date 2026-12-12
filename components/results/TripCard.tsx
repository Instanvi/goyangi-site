"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Bus,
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
  Users,
} from "@phosphor-icons/react";
import type { Amenity, OnlineTrip } from "@/lib/types";
import { cn, formatDuration, formatTime, formatXAF } from "@/lib/utils";

interface TripCardProps {
  trip: OnlineTrip;
  isCheapest?: boolean;
  isFastest?: boolean;
  onSelect: (trip: OnlineTrip) => void;
}

const AMENITY_META: Record<
  Amenity,
  { label: string; icon: React.ComponentType<{ size?: number; weight?: "regular" | "fill" | "duotone" }> }
> = {
  ac: { label: "Air conditioning", icon: Snowflake },
  wifi: { label: "Wi-Fi", icon: WifiHigh },
  usb: { label: "Charging ports", icon: PlugCharging },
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

  const isLowSeats = trip.seatsAvailable > 0 && trip.seatsAvailable <= 5;
  const isSoldOut = trip.seatsAvailable === 0;
  const standardFare =
    trip.busClass === "standard"
      ? trip.priceMinor
      : Math.round((trip.priceMinor * 0.78) / 500) * 500;
  const vipFare =
    trip.busClass === "vip"
      ? trip.priceMinor
      : Math.round((trip.priceMinor * 1.3) / 500) * 500;

  const shortName =
    trip.organizationShortName ||
    trip.organizationName
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return (
    <motion.article
      layout={!prefersReducedMotion}
      transition={{ duration: 0.2 }}
      className="overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-shadow hover:shadow-md"
    >
      {/* Main Horizontal Row */}
      <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-[175px_1fr_185px] lg:items-center lg:gap-0">
        {/* Left: Operator Badge & Name */}
        <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-start lg:justify-center lg:pr-4">
          <div className="flex items-center gap-2.5 lg:flex-col lg:items-start lg:gap-1.5">
            <span
              className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold text-white shadow-xs"
              style={{ backgroundColor: trip.organizationAccentColor || "#A00C0C" }}
            >
              {shortName}
            </span>
            <div>
              <div className="text-sm font-bold text-foreground">
                {trip.organizationName}
              </div>
              {trip.organizationRating && (
                <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <Star size={12} weight="fill" className="text-amber-500" />
                  <span className="tabular-nums font-semibold text-foreground">
                    {trip.organizationRating}
                  </span>
                  {trip.organizationReviewCount && (
                    <span>({trip.organizationReviewCount})</span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1 lg:hidden">
            {isCheapest && (
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {t("cheapestBadge")}
              </span>
            )}
            {isFastest && (
              <span className="rounded bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-600 dark:bg-primary-950/60 dark:text-primary-300">
                {t("fastestBadge")}
              </span>
            )}
          </div>
        </div>

        {/* Center: Departure -> Bus Duration Line -> Arrival */}
        <div className="flex items-center gap-3 sm:gap-5 lg:px-5">
          <div className="min-w-[68px]">
            <div className="tabular-nums font-heading text-lg font-extrabold text-foreground sm:text-xl">
              {formatTime(trip.departureAt, locale)}
            </div>
            <div className="truncate text-xs font-semibold text-foreground">
              {trip.originName || trip.originCity}
            </div>
            {trip.originName && trip.originName !== trip.originCity && (
              <div className="truncate text-[11px] text-muted-foreground">
                {trip.originCity}
              </div>
            )}
          </div>

          <div className="flex flex-1 flex-col items-center">
            <span className="tabular-nums text-xs font-medium text-muted-foreground">
              {formatDuration(trip.estimatedDurationMin, locale)}
              {" · "}
              {(trip.intermediateStopsCount ?? 0) > 0
                ? t("inBetween", { count: trip.intermediateStopsCount })
                : t("direct")}
            </span>
            <div className="relative my-1.5 flex w-full items-center">
              <span className="h-2 w-2 rounded-full bg-neutral-300 dark:bg-neutral-600" />
              <span className="h-[1.5px] flex-1 bg-border" />
              <Bus
                size={15}
                weight="fill"
                className="mx-1.5 shrink-0 text-primary-500"
                aria-hidden="true"
              />
              <span className="h-[1.5px] flex-1 bg-border" />
              <span className="h-2 w-2 rounded-full bg-neutral-300 dark:bg-neutral-600" />
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold",
                isSoldOut
                  ? "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                  : isLowSeats
                  ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                  : "bg-muted text-muted-foreground"
              )}
            >
              <Users size={11} weight="bold" aria-hidden="true" />
              {isSoldOut
                ? t("soldOut")
                : isLowSeats
                ? t("fewSeats", { count: trip.seatsAvailable })
                : t("seatsLeft", { count: trip.seatsAvailable })}
            </span>
          </div>

          <div className="min-w-[68px] text-right">
            <div className="tabular-nums font-heading text-lg font-extrabold text-foreground sm:text-xl">
              {formatTime(trip.estimatedArrivalAt, locale)}
            </div>
            <div className="truncate text-xs font-semibold text-foreground">
              {trip.destinationName || trip.destinationCity}
            </div>
            {trip.destinationName &&
              trip.destinationName !== trip.destinationCity && (
                <div className="truncate text-[11px] text-muted-foreground">
                  {trip.destinationCity}
                </div>
              )}
          </div>
        </div>

        {/* Right: Price & Select Seat CTA */}
        <div className="flex items-center justify-between gap-4 border-t border-border pt-3 lg:flex-col lg:items-end lg:justify-center lg:gap-2.5 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <div className="text-left lg:text-right">
            <div className="flex items-baseline gap-1 lg:justify-end">
              <span className="text-[11px] font-medium text-muted-foreground">
                From
              </span>
              <span className="tabular-nums font-heading text-lg font-extrabold text-foreground sm:text-xl">
                {formatXAF(trip.priceMinor, locale)}
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground">per seat</div>
          </div>

          <button
            type="button"
            disabled={isSoldOut}
            onClick={() => onSelect(trip)}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-primary-500 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-600 active:scale-[0.98] disabled:opacity-40 lg:w-full"
          >
            <span>{t("selectTrip")}</span>
            <ArrowRight size={15} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Subtle Footer Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-neutral-50/70 px-4 py-2.5 text-xs dark:bg-neutral-900/40 sm:px-5 lg:flex-nowrap">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex min-w-0 items-center gap-1 truncate font-semibold text-foreground">
            <MapPin size={13} weight="fill" className="shrink-0 text-primary-500" />
            <span className="truncate">
              {trip.originName} → {trip.destinationName}
            </span>
          </span>

          <div className="hidden shrink-0 items-center gap-2.5 text-muted-foreground xl:flex">
            {trip.amenities.slice(0, 3).map((a) => {
              const meta = AMENITY_META[a];
              if (!meta) return null;
              const Icon = meta.icon;
              return (
                <span key={a} className="inline-flex items-center gap-1">
                  <Icon size={13} weight="regular" />
                  <span>{meta.label}</span>
                </span>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="tabular-nums rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
            Std {formatXAF(standardFare, locale)}
          </span>
          <span className="tabular-nums rounded bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300">
            VIP {formatXAF(vipFare, locale)}
          </span>

          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            className="inline-flex min-h-[28px] items-center gap-1 pl-1 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
          >
            <span>{expanded ? t("hideDetails") : t("details")}</span>
            <CaretDown
              size={13}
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
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="border-t border-border bg-card p-4 sm:p-5"
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {t("stops")} ({trip.routeCode})
                </h4>
                <ol className="mt-2.5 space-y-2">
                  {(trip.stops ?? []).map((stop, i) => (
                    <li key={stop.id ?? i} className="flex items-start gap-3 text-sm">
                      <span className="tabular-nums w-12 shrink-0 font-semibold text-foreground">
                        {stop.time}
                      </span>
                      <MapPin
                        size={15}
                        weight={stop.type === "stop" ? "regular" : "fill"}
                        className="mt-0.5 shrink-0 text-primary-500"
                      />
                      <span className="text-foreground">{stop.station}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {t("policies")}
                </h4>
                {trip.luggagePolicy && (
                  <div className="flex items-start gap-2 text-sm text-foreground">
                    <SuitcaseRolling size={16} className="mt-0.5 shrink-0 text-primary-500" />
                    <span>{trip.luggagePolicy}</span>
                  </div>
                )}
                {trip.cancellationPolicy && (
                  <div className="flex items-start gap-2 text-sm text-foreground">
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                    <span>{trip.cancellationPolicy}</span>
                  </div>
                )}
                {trip.busModel && (
                  <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{trip.busModel}</span> ·{" "}
                    {trip.busClass.toUpperCase()} · {trip.seatsTotal} seats
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
