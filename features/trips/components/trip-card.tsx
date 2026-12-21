"use client";

import { memo, useCallback, useMemo, useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Bus,
  CaretDown,
  Star,
  MapPin,
  SuitcaseRolling,
  ShieldCheck,
  Users,
} from "@phosphor-icons/react";
import { useAmenities } from "@/features/amenities/hooks/use-amenities";
import {
  amenityIcon,
  amenityLabel,
} from "@/features/amenities/lib/amenity-icons";
import { Button } from "@/components/ui/button";
import { prefetchTripSeatMap } from "@/features/seats/hooks/use-seats";
import {
  busClassBadgeClass,
  formatCatalogCode,
} from "@/features/trips/constants";
import { StationStatusBadge } from "@/features/trips/components/station-status-badge";
import { BookingKindBadge } from "@/features/bookings/components/booking-kind-badge";
import { isUnder24HoursToDeparture } from "@/features/bookings/lib/kind";
import { isReserveOnlyOrigin } from "@/features/trips/lib/origin-bookability";
import { prefetchTripDetail } from "@/features/trips/hooks/use-trips";
import type { AmenityCatalogItem, OnlineTrip } from "@/lib/types";
import { cn, formatDuration, formatTime, formatXAF } from "@/lib/utils";

interface TripCardProps {
  trip: OnlineTrip;
  isCheapest?: boolean;
  isFastest?: boolean;
  amenityByCode?: Record<string, AmenityCatalogItem>;
  onSelect: (trip: OnlineTrip) => void;
}

export const TripCard = memo(function TripCard({
  trip,
  isCheapest = false,
  isFastest = false,
  amenityByCode: externalAmenityByCode,
  onSelect,
}: TripCardProps) {
  const t = useTranslations("search");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const [isSelecting, startSelect] = useTransition();
  const { data: amenityCatalog = [] } = useAmenities();
  const amenityByCode = useMemo(() => {
    if (externalAmenityByCode) return externalAmenityByCode;
    return Object.fromEntries(amenityCatalog.map((a) => [a.code, a]));
  }, [externalAmenityByCode, amenityCatalog]);

  const prefetchTrip = useCallback(() => {
    void prefetchTripDetail(queryClient, trip.id);
    void prefetchTripSeatMap(queryClient, trip.id);
  }, [queryClient, trip.id]);

  const isLowSeats = trip.seatsAvailable > 0 && trip.seatsAvailable <= 5;
  const isSoldOut = trip.seatsAvailable === 0;
  const reserveOnly = isReserveOnlyOrigin({
    operatingStatus: trip.originOperatingStatus,
    connectivity: trip.originConnectivity,
  });
  const counterOnly =
    reserveOnly && isUnder24HoursToDeparture(trip.departureAt);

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
      onMouseEnter={prefetchTrip}
      onFocus={prefetchTrip}
      className={cn(
        "overflow-hidden rounded-[5px] border border-border bg-white shadow-sm transition-shadow hover:shadow-md dark:border-neutral-800 dark:bg-card",
        isSelecting && "ring-2 ring-primary-400/50 shadow-md"
      )}
    >
      {/* Main Horizontal Row */}
      <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-[175px_1fr_185px] lg:items-center lg:gap-0">
        {/* Left: Operator Badge & Name */}
        <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-start lg:justify-center lg:pr-4">
          <div className="flex items-center gap-2.5 lg:flex-col lg:items-start lg:gap-1.5">
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-medium text-white shadow-xs"
              style={{ backgroundColor: trip.organizationAccentColor || "#A00C0C" }}
            >
              {shortName}
            </span>
            <div>
              <div className="text-sm font-medium text-foreground">
                {trip.organizationName}
              </div>
              {trip.organizationRating && (
                <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <Star size={12} weight="fill" className="text-amber-500" />
                  <span className="tabular-nums font-medium text-foreground">
                    {trip.organizationRating}
                  </span>
                  {trip.organizationReviewCount && (
                    <span>({trip.organizationReviewCount})</span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 lg:hidden">
            {isCheapest && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium tracking-wide text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
                {t("cheapestBadge")}
              </span>
            )}
            {isFastest && (
              <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium tracking-wide text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-200">
                {t("fastestBadge")}
              </span>
            )}
            {counterOnly ? (
              <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium tracking-wide text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
                {t("counterOnlyBadge")}
              </span>
            ) : (
              <BookingKindBadge
                kind={reserveOnly ? "reservation" : "booking"}
                label={reserveOnly ? t("reserveOnlyBadge") : t("bookingBadge")}
                className="py-1 text-xs"
              />
            )}
          </div>
        </div>

        {/* Center: Departure -> Bus Duration Line -> Arrival */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4 lg:px-5">
          <div className="min-w-0">
            <div className="tabular-nums font-heading text-base font-medium text-foreground sm:text-lg">
              {formatTime(trip.departureAt, locale)}
            </div>
            <div className="text-sm font-normal text-foreground">
              {trip.originCity}
            </div>
            {trip.originName && trip.originName !== trip.originCity ? (
              <div
                className="line-clamp-2 text-xs text-muted-foreground"
                title={trip.originName}
              >
                {trip.originName}
              </div>
            ) : null}
          </div>

          <div className="flex w-max shrink-0 flex-col items-center px-0.5">
            <span className="whitespace-nowrap text-center text-xs font-medium text-muted-foreground">
              <span className="tabular-nums">
                {formatDuration(trip.estimatedDurationMin, locale)}
              </span>
              {" · "}
              {(trip.intermediateStopsCount ?? 0) > 0
                ? t("inBetween", { count: trip.intermediateStopsCount ?? 0 })
                : t("direct")}
            </span>
            <div className="my-1.5 flex w-full items-center">
              <span className="h-2 w-2 shrink-0 rounded-full bg-neutral-300 dark:bg-neutral-600" />
              <span className="h-[1.5px] flex-1 bg-border" />
              <Bus
                size={15}
                weight="fill"
                className="mx-1 shrink-0 text-primary-500"
                aria-hidden="true"
              />
              <span className="h-[1.5px] flex-1 bg-border" />
              <span className="h-2 w-2 shrink-0 rounded-full bg-neutral-300 dark:bg-neutral-600" />
            </div>
            <span className="inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-black">
              <Users size={12} weight="bold" aria-hidden="true" />
              {isSoldOut
                ? t("soldOut")
                : isLowSeats
                  ? t("fewSeats", { count: trip.seatsAvailable })
                  : t("seatsLeft", { count: trip.seatsAvailable })}
            </span>
          </div>

          <div className="min-w-0 text-right">
            <div className="tabular-nums font-heading text-base font-medium text-foreground sm:text-lg">
              {formatTime(trip.estimatedArrivalAt, locale)}
            </div>
            <div className="text-sm font-normal text-foreground">
              {trip.destinationCity}
            </div>
            {trip.destinationName &&
            trip.destinationName !== trip.destinationCity ? (
              <div
                className="line-clamp-2 text-xs text-muted-foreground"
                title={trip.destinationName}
              >
                {trip.destinationName}
              </div>
            ) : null}
          </div>
        </div>

        {/* Right: Price & Select Seat CTA */}
        <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-stretch lg:justify-center lg:gap-2.5 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <div className="text-left sm:text-right lg:text-right">
            <div className="flex items-baseline gap-1 sm:justify-end lg:justify-end">
              <span className="tabular-nums font-heading text-base font-medium text-foreground sm:text-lg">
                {formatXAF(trip.priceMinor, locale)}
              </span>
            </div>
            <div className="text-xs text-muted-foreground">per seat</div>
          </div>

          <Button
            type="button"
            disabled={isSoldOut || counterOnly}
            loading={isSelecting}
            onClick={() => {
              prefetchTrip();
              startSelect(() => onSelect(trip));
            }}
            className="min-h-[48px] w-full rounded-[5px] bg-primary-500 px-4 text-sm font-medium shadow-xs hover:bg-primary-600 sm:w-auto lg:w-full"
          >
            <span>
              {counterOnly
                ? t("counterOnlyBadge")
                : reserveOnly
                  ? t("selectReserveTrip")
                  : t("selectTrip")}
            </span>
            {!isSelecting && !counterOnly && (
              <ArrowRight size={15} weight="bold" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {/* Compact footer: status + class + details only */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/70 px-4 py-2 dark:border-neutral-800 sm:px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {(trip.originOperatingStatus || trip.originConnectivity) && (
            <StationStatusBadge
              operatingStatus={trip.originOperatingStatus}
              connectivity={trip.originConnectivity}
            />
          )}
          {counterOnly ? (
            <span
              title={t("counterOnlyBadgeHint")}
              className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium tracking-wide text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200"
            >
              {t("counterOnlyBadge")} · {t("counterOnlyBadgeHint")}
            </span>
          ) : (
            <BookingKindBadge
              kind={reserveOnly ? "reservation" : "booking"}
              label={reserveOnly ? t("reserveOnlyBadge") : t("bookingBadge")}
              hint={
                reserveOnly ? t("reserveOnlyBadgeHint") : t("bookingBadgeHint")
              }
              className="py-1 text-xs"
            />
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium tracking-wide",
              busClassBadgeClass(trip.busClass)
            )}
          >
            {formatCatalogCode(trip.busClass)}
          </span>

          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            className="inline-flex min-h-[44px] items-center gap-1 px-1 text-sm font-medium text-black hover:text-neutral-700"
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
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="border-t border-border p-4 sm:p-5"
          >
            <div className="mb-5 rounded-[5px] bg-muted/50 px-3 py-2.5 dark:bg-muted/30">
              <div className="flex items-start gap-2 text-sm text-foreground">
                <MapPin
                  size={16}
                  weight="fill"
                  className="mt-0.5 shrink-0 text-primary-500"
                />
                <div className="min-w-0">
                  <p className="font-medium break-words">
                    {trip.originName || trip.originCity}
                    <span className="mx-1.5 text-muted-foreground">→</span>
                    {trip.destinationName || trip.destinationCity}
                  </p>
                  {(trip.originName && trip.originName !== trip.originCity) ||
                  (trip.destinationName &&
                    trip.destinationName !== trip.destinationCity) ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {trip.originCity} → {trip.destinationCity}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <h4 className="text-xs font-medium normal-case tracking-normal text-muted-foreground">
                  {t("stops")}
                  {trip.routeCode ? ` · ${trip.routeCode}` : ""}
                </h4>
                <ol className="mt-2.5 space-y-1.5">
                  {(trip.stops ?? []).map((stop, i) => (
                    <li
                      key={stop.id ?? i}
                      className="flex items-start gap-2.5 text-sm text-foreground"
                    >
                      <span className="tabular-nums w-11 shrink-0 pt-0.5 font-medium">
                        {formatTime(stop.time, locale)}
                      </span>
                      <MapPin
                        size={14}
                        weight={stop.type === "stop" ? "regular" : "fill"}
                        className="mt-0.5 shrink-0 text-primary-500"
                      />
                      <span className="min-w-0 break-words">{stop.station}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-4">
                {trip.amenities.length > 0 ? (
                  <div>
                    <h4 className="text-xs font-medium normal-case tracking-normal text-muted-foreground">
                      {t("amenities")}
                    </h4>
                    <ul className="mt-2.5 flex flex-wrap gap-2">
                      {trip.amenities.map((code) => {
                        const item = amenityByCode[code];
                        const Icon = amenityIcon(item?.iconKey ?? code);
                        return (
                          <li
                            key={code}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs text-foreground"
                          >
                            <Icon size={13} weight="regular" />
                            <span>{amenityLabel(item, locale, code)}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}

                <div>
                  <h4 className="text-xs font-medium normal-case tracking-normal text-muted-foreground">
                    {t("policies")}
                  </h4>
                  <div className="mt-2.5 space-y-2">
                    {trip.luggagePolicy ? (
                      <div className="flex items-start gap-2 text-sm text-foreground">
                        <SuitcaseRolling
                          size={16}
                          className="mt-0.5 shrink-0 text-primary-500"
                        />
                        <span className="break-words">{trip.luggagePolicy}</span>
                      </div>
                    ) : null}
                    {trip.cancellationPolicy ? (
                      <div className="flex items-start gap-2 text-sm text-foreground">
                        <ShieldCheck
                          size={16}
                          className="mt-0.5 shrink-0 text-emerald-600"
                        />
                        <span className="break-words">
                          {trip.cancellationPolicy}
                        </span>
                      </div>
                    ) : null}
                    {!trip.luggagePolicy && !trip.cancellationPolicy ? (
                      <p className="text-sm text-muted-foreground">
                        {t("noPolicies")}
                      </p>
                    ) : null}
                    {trip.busModel ? (
                      <p className="text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {trip.busModel}
                        </span>
                        {" · "}
                        {formatCatalogCode(trip.busClass)}
                        {" · "}
                        {trip.seatsTotal} seats
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
});
