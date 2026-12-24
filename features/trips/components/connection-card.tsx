"use client";

import { memo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Clock, Path } from "@phosphor-icons/react";
import { RecommendedBar } from "@/features/trips/components/recommended-bar";
import { SaleActions } from "@/features/trips/components/sale-actions";
import {
  getConnectionSaleOptions,
  type SaleMode,
} from "@/features/trips/lib/origin-bookability";
import type { TripConnection } from "../types";
import { formatDuration, formatTime, formatXAF } from "@/lib/utils";

interface ConnectionCardProps {
  connection: TripConnection;
  pax: number;
  isRecommended?: boolean;
  onSelect: (connection: TripConnection, mode: SaleMode) => void;
  onNextDay?: () => void;
}

export const ConnectionCard = memo(function ConnectionCard({
  connection,
  pax,
  isRecommended = false,
  onSelect,
  onNextDay,
}: ConnectionCardProps) {
  const t = useTranslations("search");
  const locale = useLocale();
  const [leg1, leg2] = connection.legs;

  if (!leg1 || !leg2) return null;

  const seatsAvailable = Math.min(leg1.seatsAvailable, leg2.seatsAvailable);
  const saleOptions = getConnectionSaleOptions(
    [leg1, leg2].map((leg) => ({
      origin: {
        operatingStatus: leg.originOperatingStatus,
        connectivity: leg.originConnectivity,
      },
      departureAt: leg.departureAt,
    }))
  );

  return (
    <article className="overflow-hidden rounded-[5px] border border-border bg-white shadow-sm dark:border-neutral-800 dark:bg-card">
      {isRecommended ? <RecommendedBar /> : null}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Path size={16} className="text-primary" weight="bold" />
          <span className="text-sm font-medium text-foreground">
            {t("connectionLabel")}
          </span>
          <span className="text-sm text-muted-foreground">
            {t("connectionLayover", {
              hub: connection.transferHub.city || connection.transferHub.name,
              minutes: connection.layoverMinutes,
            })}
          </span>
        </div>
      </div>

      <div className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="space-y-3">
          {[leg1, leg2].map((leg) => (
            <div
              key={`${connection.connectionKey}-${leg.legSequence}`}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
            >
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                {leg.legSequence}
              </span>
              <span className="font-medium tabular-nums text-foreground">
                {formatTime(leg.departureAt, locale)}
              </span>
              <ArrowRight size={14} className="text-muted-foreground" />
              <span className="font-medium tabular-nums text-foreground">
                {formatTime(leg.arrivalAt, locale)}
              </span>
              <span className="text-muted-foreground">
                {leg.origin} → {leg.destination}
              </span>
              <span className="text-sm text-muted-foreground">
                {leg.operatorName}
              </span>
            </div>
          ))}
          {connection.stationChange && connection.departureHub ? (
            <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
              {t("stationChange", {
                city: connection.transferHub.city,
                arrive: connection.transferHub.name,
                leave: connection.departureHub.name,
              })}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock size={14} />
              {formatDuration(connection.totalDurationMinutes, locale)}
            </span>
            <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium text-foreground">
              {connection.crossOperator
                ? t("twoCompanies")
                : t("sameCompany")}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:w-[220px]">
          <div className="text-right">
            <div className="text-lg font-medium tabular-nums text-foreground">
              {formatXAF(connection.grandTotalMinor, locale)}
            </div>
            <div className="text-sm text-muted-foreground">
              {t("perPassengerBothBuses")}
            </div>
            {connection.serviceFeeMinor > 0 ? (
              <div className="text-sm text-muted-foreground">
                {t("connectionFeeNote", {
                  fee: formatXAF(connection.serviceFeeMinor, locale),
                })}
              </div>
            ) : null}
          </div>
          <SaleActions
            options={saleOptions}
            soldOut={seatsAvailable <= 0}
            notEnoughSeats={
              seatsAvailable > 0 && seatsAvailable < pax ? pax : 0
            }
            onNextDay={onNextDay}
            onSelect={(mode) => onSelect(connection, mode)}
          />
        </div>
      </div>
    </article>
  );
});
