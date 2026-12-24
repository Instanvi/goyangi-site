"use client";

import { memo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Clock, Path } from "@phosphor-icons/react";
import { SaleActions } from "@/features/trips/components/sale-actions";
import {
  getConnectionSaleOptions,
  type SaleMode,
} from "@/features/trips/lib/origin-bookability";
import type { TripConnection } from "../types";
import { formatDuration, formatTime, formatXAF } from "@/lib/utils";

interface ConnectionCardProps {
  connection: TripConnection;
  onSelect: (connection: TripConnection, mode: SaleMode) => void;
  onNextDay?: () => void;
}

export const ConnectionCard = memo(function ConnectionCard({
  connection,
  onSelect,
  onNextDay,
}: ConnectionCardProps) {
  const t = useTranslations("search");
  const locale = useLocale();
  const [leg1, leg2] = connection.legs;

  if (!leg1 || !leg2) return null;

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
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock size={14} />
              {formatDuration(connection.totalDurationMinutes, locale)}
            </span>
            {connection.crossOperator ? (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
                {t("connectionCrossOperator")}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:w-[220px]">
          <div className="text-right">
            <div className="text-lg font-medium tabular-nums text-foreground">
              {formatXAF(connection.grandTotalMinor, locale)}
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
            onNextDay={onNextDay}
            onSelect={(mode) => onSelect(connection, mode)}
          />
        </div>
      </div>
    </article>
  );
});
