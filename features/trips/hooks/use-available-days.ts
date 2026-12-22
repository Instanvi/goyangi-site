"use client";

import { useMemo } from "react";
import { addDaysISO, getTodayISO } from "@/lib/utils";
import { CALENDAR_DAYS } from "../api/trips.service";
import { useDatePrices } from "./use-trips";

function toISO(day: Date): string {
  const m = String(day.getMonth() + 1).padStart(2, "0");
  const d = String(day.getDate()).padStart(2, "0");
  return `${day.getFullYear()}-${m}-${d}`;
}

/** DatePicker props marking the days that have buses on a route. */
export function useAvailableDays(fromTownId: string, toTownId: string) {
  const { data, isPlaceholderData } = useDatePrices(fromTownId, toTownId);
  const known = isPlaceholderData ? undefined : data;

  return useMemo(() => {
    if (!known || !fromTownId || !toTownId) return {};
    const days = new Set(known.map((d) => d.date));
    const lastKnown = addDaysISO(getTodayISO(), CALENDAR_DAYS - 1);
    return {
      isMarked: (day: Date) => days.has(toISO(day)),
      isDimmed: (day: Date) => {
        const iso = toISO(day);
        return iso <= lastKnown && !days.has(iso);
      },
    };
  }, [known, fromTownId, toTownId]);
}
