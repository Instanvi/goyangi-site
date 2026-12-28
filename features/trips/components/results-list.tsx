"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { ArrowCounterClockwise, Bus, WarningCircle } from "@phosphor-icons/react";
import { TripCard } from "@/components/results/TripCard";
import { ConnectionCard } from "@/features/trips/components/connection-card";
import type { SaleMode } from "@/features/trips/lib/origin-bookability";
import type { TripConnection } from "@/features/trips/types";
import type { OnlineTrip } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const STATE_CLASS =
  "flex flex-col items-center rounded-xl border border-border bg-card p-10 text-center shadow-sm";

function ResultItem({ index, children }: { index: number; children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.22,
        delay: prefersReducedMotion ? 0 : Math.min(index * 0.04, 0.28),
      }}
    >
      {children}
    </motion.div>
  );
}

export function ResultsList({
  trips,
  connections,
  tripDay,
  selectedDay,
  groupByDay,
  pax,
  onSelectTrip,
  onSelectConnection,
  onNextDay,
}: {
  trips: OnlineTrip[];
  connections: TripConnection[];
  tripDay: Map<string, string>;
  selectedDay: string;
  groupByDay: boolean;
  pax: number;
  onSelectTrip: (trip: OnlineTrip, mode: SaleMode) => void;
  onSelectConnection: (connection: TripConnection, mode: SaleMode) => void;
  onNextDay?: () => void;
}) {
  const t = useTranslations("search");
  const locale = useLocale();

  /**
   * One clear suggestion: a direct bus with enough seats, else the quickest trip
   * with a change. Shown only when the passenger has to choose between the two.
   */
  const recommendedTripId =
    connections.length > 0
      ? trips.find((trip) => trip.seatsAvailable >= pax)?.id
      : undefined;
  const recommendedConnectionKey = recommendedTripId
    ? undefined
    : connections.find((c) => c.legs.every((leg) => leg.seatsAvailable >= pax))
        ?.connectionKey;
  const cheapestPrice = Math.min(...trips.map((trip) => trip.priceMinor));
  const fastestDuration = Math.min(...trips.map((trip) => trip.estimatedDurationMin));

  return (
    // The options that fit the passengers come first.
    <div className="flex flex-col gap-6">
      {trips.length > 0 && (
        <div className={cn("space-y-3.5", recommendedConnectionKey && "order-2")}>
          {connections.length > 0 ? (
            <h2 className="text-sm font-medium text-foreground">{t("directTripsTitle")}</h2>
          ) : null}
          {trips.map((trip, index) => {
            const day = tripDay.get(trip.id) ?? selectedDay;
            const startsDay =
              groupByDay && (index === 0 || tripDay.get(trips[index - 1].id) !== day);
            return (
              <ResultItem key={trip.id} index={index}>
                {startsDay ? (
                  <h3
                    className={cn(
                      "mb-2 font-date text-sm font-medium",
                      day === selectedDay
                        ? "text-primary-700 dark:text-primary-300"
                        : "text-foreground"
                    )}
                  >
                    {formatDate(day, locale, {
                      weekday: "long",
                      day: "numeric",
                      month: "short",
                    })}
                    {day === selectedDay ? ` · ${t("chosenDay")}` : ""}
                  </h3>
                ) : null}
                <TripCard
                  trip={trip}
                  pax={pax}
                  isRecommended={trip.id === recommendedTripId}
                  isCheapest={trips.length > 1 && trip.priceMinor === cheapestPrice}
                  isFastest={
                    trips.length > 1 && trip.estimatedDurationMin === fastestDuration
                  }
                  onSelect={onSelectTrip}
                  onNextDay={onNextDay}
                />
              </ResultItem>
            );
          })}
        </div>
      )}

      {connections.length > 0 && (
        <div className="space-y-3.5">
          <div>
            <h2 className="text-sm font-medium text-foreground">{t("connectionsTitle")}</h2>
            <p className="text-sm text-muted-foreground">{t("connectionsSubtitle")}</p>
          </div>
          {connections.map((connection, index) => (
            <ResultItem key={connection.connectionKey} index={index}>
              <ConnectionCard
                connection={connection}
                pax={pax}
                isRecommended={connection.connectionKey === recommendedConnectionKey}
                onSelect={onSelectConnection}
                onNextDay={onNextDay}
              />
            </ResultItem>
          ))}
        </div>
      )}
    </div>
  );
}

export function ResultsError({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("search");
  return (
    <div className={STATE_CLASS}>
      <WarningCircle size={36} className="text-red-500" />
      <h3 className="mt-3 font-heading text-base font-medium text-foreground">
        {t("errorTitle")}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">{t("errorSubtitle")}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-primary-500 px-5 text-sm font-medium text-white"
      >
        <ArrowCounterClockwise size={16} />
        {t("retry")}
      </button>
    </div>
  );
}

export function ResultsEmpty({
  filteredOut,
  isToday,
  nextAvailableDay,
  onNextDay,
  onClearFilters,
}: {
  filteredOut: boolean;
  isToday: boolean;
  nextAvailableDay?: string;
  onNextDay?: () => void;
  onClearFilters?: () => void;
}) {
  const t = useTranslations("search");
  const locale = useLocale();
  return (
    <div className={STATE_CLASS}>
      <Bus size={36} className="text-muted-foreground" />
      <h3 className="mt-3 font-heading text-base font-medium text-foreground">
        {filteredOut
          ? t("emptyTitle")
          : isToday
            ? t("emptyTodayTitle")
            : t("emptyDayTitle")}
      </h3>
      {filteredOut ? (
        <p className="mt-1 text-sm text-muted-foreground">{t("emptySubtitle")}</p>
      ) : null}
      {nextAvailableDay && !filteredOut ? (
        <button
          type="button"
          onClick={onNextDay}
          className="mt-5 min-h-[44px] rounded-lg bg-primary-500 px-5 text-sm font-medium text-white hover:bg-primary-600"
        >
          {t("seeNextDay")} · {formatDate(nextAvailableDay, locale)}
        </button>
      ) : null}
      {onClearFilters && filteredOut ? (
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-5 min-h-[42px] rounded-lg border border-border px-4 text-sm font-medium text-foreground hover:bg-muted"
        >
          {t("clearFilters")}
        </button>
      ) : null}
    </div>
  );
}
