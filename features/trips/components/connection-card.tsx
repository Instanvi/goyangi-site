"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Clock, Path } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import type { TripConnection } from "../types";
import { cn, formatDuration, formatTime, formatXAF } from "@/lib/utils";

interface ConnectionCardProps {
  connection: TripConnection;
  onSelect: (connection: TripConnection) => void;
}

export function ConnectionCard({ connection, onSelect }: ConnectionCardProps) {
  const t = useTranslations("search");
  const locale = useLocale();
  const [isSelecting, startSelect] = useTransition();
  const [leg1, leg2] = connection.legs;

  if (!leg1 || !leg2) return null;

  return (
    <article className="overflow-hidden rounded-[5px] border border-border bg-white shadow-sm dark:border-neutral-800 dark:bg-card">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <Path size={16} className="text-primary" weight="bold" />
        <span className="text-xs font-semibold text-foreground">
          {t("connectionLabel")}
        </span>
        <span className="text-xs text-muted-foreground">
          {t("connectionLayover", {
            hub: connection.transferHub.city || connection.transferHub.name,
            minutes: connection.layoverMinutes,
          })}
        </span>
      </div>

      <div className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="space-y-3">
          {[leg1, leg2].map((leg) => (
            <div
              key={`${connection.connectionKey}-${leg.legSequence}`}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
            >
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                {leg.legSequence}
              </span>
              <span className="font-semibold tabular-nums text-foreground">
                {formatTime(leg.departureAt, locale)}
              </span>
              <ArrowRight size={14} className="text-muted-foreground" />
              <span className="font-semibold tabular-nums text-foreground">
                {formatTime(leg.arrivalAt, locale)}
              </span>
              <span className="text-muted-foreground">
                {leg.origin} → {leg.destination}
              </span>
              <span className="text-xs text-muted-foreground">
                {leg.operatorName}
              </span>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock size={14} />
              {formatDuration(connection.totalDurationMinutes)}
            </span>
            {connection.crossOperator ? (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
                {t("connectionCrossOperator")}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          <div className="text-right">
            <div className="text-lg font-bold tabular-nums text-foreground">
              {formatXAF(connection.grandTotalMinor)}
            </div>
            {connection.serviceFeeMinor > 0 ? (
              <div className="text-[11px] text-muted-foreground">
                {t("connectionFeeNote", {
                  fee: formatXAF(connection.serviceFeeMinor),
                })}
              </div>
            ) : null}
          </div>
          <Button
            type="button"
            loading={isSelecting}
            className={cn("w-full sm:w-auto")}
            onClick={() => startSelect(() => onSelect(connection))}
          >
            {t("selectConnection")}
          </Button>
        </div>
      </div>
    </article>
  );
}
