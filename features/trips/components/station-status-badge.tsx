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
          "rounded-full border-0 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
          operatingStatus === "active"
            ? "bg-emerald-50 text-emerald-700"
            : operatingStatus === "closed"
              ? "bg-amber-50 text-amber-800"
              : "bg-neutral-100 text-neutral-600"
        )}
      >
        {statusLabel}
      </Badge>
      {connLabel ? (
        <Badge
          className={cn(
            "rounded-full border-0 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
            connectivity === "online"
              ? "bg-sky-50 text-sky-700"
              : "bg-neutral-100 text-neutral-500"
          )}
        >
          {connLabel}
        </Badge>
      ) : null}
    </div>
  );
}
