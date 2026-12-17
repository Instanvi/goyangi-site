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

const chipClass =
  "inline-flex items-center rounded-full border-0 bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium normal-case tracking-normal text-black";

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
      <span className={chipClass}>{statusLabel}</span>
      {connLabel ? <span className={chipClass}>{connLabel}</span> : null}
    </div>
  );
}
