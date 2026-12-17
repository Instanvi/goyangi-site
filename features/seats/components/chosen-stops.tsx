"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, MapPin } from "@phosphor-icons/react";
import type { OnlineTrip } from "@/lib/types";
import { cn, formatTime } from "@/lib/utils";

interface ChosenStopsProps {
  trip: Pick<
    OnlineTrip,
    | "originName"
    | "originCity"
    | "destinationName"
    | "destinationCity"
    | "departureAt"
    | "estimatedArrivalAt"
    | "intermediateStopsCount"
  >;
  compact?: boolean;
  className?: string;
}

/** Boarding and drop-off stations for the segment the passenger selected. */
export function ChosenStops({ trip, compact = false, className }: ChosenStopsProps) {
  const t = useTranslations("search");
  const locale = useLocale();
  const between = trip.intermediateStopsCount ?? 0;
  const boardName = trip.originName || trip.originCity;
  const dropName = trip.destinationName || trip.destinationCity;
  if (!boardName && !dropName) return null;

  return (
    <div
      className={cn(
        compact
          ? "mt-2 space-y-1 text-xs"
          : "mb-4 rounded-[5px] border border-border bg-card p-4 shadow-xs sm:p-5",
        className
      )}
    >
      {!compact && (
        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
          <MapPin size={16} weight="fill" className="text-primary-500" />
          <span>{t("yourStops")}</span>
        </div>
      )}
      <div className={cn("grid gap-3", compact ? "grid-cols-1" : "sm:grid-cols-2")}>
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {t("boardAt")}
          </div>
          <div className="mt-0.5 font-medium text-foreground">{boardName}</div>
          <div className="text-xs text-muted-foreground">
            {trip.originCity}
            {trip.departureAt ? ` · ${formatTime(trip.departureAt, locale)}` : ""}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {t("dropOff")}
          </div>
          <div className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-foreground">
            {!compact && <ArrowRight size={13} weight="bold" className="text-primary-500 sm:hidden" />}
            {dropName}
          </div>
          <div className="text-xs text-muted-foreground">
            {trip.destinationCity}
            {trip.estimatedArrivalAt
              ? ` · ${formatTime(trip.estimatedArrivalAt, locale)}`
              : ""}
          </div>
        </div>
      </div>
      {between > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          {t("inBetween", { count: between })}
        </p>
      )}
    </div>
  );
}
