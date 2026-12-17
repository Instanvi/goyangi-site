"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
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
      <Badge
        className={cn(
          "rounded-full border-0 px-2.5 py-0.5 text-[11px] font-medium normal-case tracking-normal text-neutral-900 dark:text-neutral-100",
          operatingStatus === "active"
            ? "bg-emerald-50"
            : operatingStatus === "closed"
              ? "bg-amber-50"
              : "bg-neutral-100 dark:bg-neutral-800"
        )}
      >
        {statusLabel}
      </Badge>
      {connLabel ? (
        <Badge
          className={cn(
            "rounded-full border-0 px-2.5 py-0.5 text-[11px] font-medium normal-case tracking-normal text-neutral-900 dark:text-neutral-100",
            connectivity === "online"
              ? "bg-sky-50 dark:bg-sky-950/40"
              : "bg-neutral-100 dark:bg-neutral-800"
          )}
        >
          {connLabel}
        </Badge>
      ) : null}
    </div>
  );
}
