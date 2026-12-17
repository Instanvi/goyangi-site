"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type {
  StationConnectivity,
  StationOperatingStatus,
} from "../types";

interface StationStatusBadgeProps {
  operatingStatus?: StationOperatingStatus;
  connectivity?: StationConnectivity;
  className?: string;
}

const baseChip =
  "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium normal-case tracking-wide";

function operatingChipClass(status: StationOperatingStatus): string {
  if (status === "closed") {
    return "border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-200";
  }
  if (status === "inactive") {
    return "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200";
  }
  // active — clear green so it stands apart from Offline / Reserve only
  return "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200";
}

function connectivityChipClass(conn: StationConnectivity): string {
  if (conn === "online") {
    return "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-200";
  }
  if (conn === "offline") {
    return "border-neutral-300 bg-neutral-100 text-neutral-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200";
  }
  return "border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300";
}

export function StationStatusBadge({
  operatingStatus = "active",
  connectivity = "unknown",
  className,
}: StationStatusBadgeProps) {
  const t = useTranslations("search");

  const statusLabel =
    operatingStatus === "closed"
      ? t("stationClosed")
      : operatingStatus === "inactive"
        ? t("stationInactive")
        : t("stationActive");

  const connLabel =
    connectivity === "online"
      ? t("stationOnline")
      : connectivity === "offline"
        ? t("stationOffline")
        : null;

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <span className={cn(baseChip, operatingChipClass(operatingStatus))}>
        {statusLabel}
      </span>
      {connLabel ? (
        <span className={cn(baseChip, connectivityChipClass(connectivity))}>
          {connLabel}
        </span>
      ) : null}
    </div>
  );
}
