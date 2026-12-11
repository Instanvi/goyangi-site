"use client";

import { useLocale } from "next-intl";
import { MapPin, ArrowRight } from "@phosphor-icons/react";
import type { TripStop } from "@/lib/types";
import { cn, formatXAF } from "@/lib/utils";

interface SegmentPickerProps {
  stops: TripStop[];
  basePriceMinor: number;
  boardingStopId: string | null;
  alightingStopId: string | null;
  onChangeSegment: (
    boardingStopId: string,
    alightingStopId: string,
    segmentPriceMinor: number
  ) => void;
}

export function resolveSegmentFare(
  stops: TripStop[],
  boardingIndex: number,
  alightingIndex: number,
  basePriceMinor: number
): number {
  const totalLegs = Math.max(1, stops.length - 1);
  const selectedLegs = Math.max(1, alightingIndex - boardingIndex);
  if (selectedLegs >= totalLegs) return basePriceMinor;
  const raw = (basePriceMinor * selectedLegs) / totalLegs;
  return Math.max(1000, Math.round(raw / 500) * 500);
}

export function SegmentPicker({
  stops,
  basePriceMinor,
  boardingStopId,
  alightingStopId,
  onChangeSegment,
}: SegmentPickerProps) {
  const locale = useLocale();

  if (stops.length < 2) return null;

  const boardingIdx = Math.max(
    0,
    stops.findIndex((s, i) => (s.id ?? `stop-${i}`) === boardingStopId)
  );
  const resolvedAlightIdx = stops.findIndex(
    (s, i) => (s.id ?? `stop-${i}`) === alightingStopId
  );
  const alightingIdx =
    resolvedAlightIdx > boardingIdx ? resolvedAlightIdx : stops.length - 1;

  const boardingStop = stops[boardingIdx];
  const alightingStop = stops[alightingIdx];
  const stopsBetween = Math.max(0, alightingIdx - boardingIdx - 1);
  const segmentFare = resolveSegmentFare(
    stops,
    boardingIdx,
    alightingIdx,
    basePriceMinor
  );

  const handleSelectBoarding = (idx: number) => {
    const newBoardingId = stops[idx].id ?? `stop-${idx}`;
    // Keep current alighting stop if still strictly after new boarding stop; otherwise move to destination
    const nextAlightIdx = alightingIdx > idx ? alightingIdx : stops.length - 1;
    const newAlightId = stops[nextAlightIdx].id ?? `stop-${nextAlightIdx}`;
    const newFare = resolveSegmentFare(stops, idx, nextAlightIdx, basePriceMinor);
    onChangeSegment(newBoardingId, newAlightId, newFare);
  };

  const handleSelectAlighting = (idx: number) => {
    if (idx <= boardingIdx) return;
    const curBoardingId = stops[boardingIdx].id ?? `stop-${boardingIdx}`;
    const newAlightId = stops[idx].id ?? `stop-${idx}`;
    const newFare = resolveSegmentFare(stops, boardingIdx, idx, basePriceMinor);
    onChangeSegment(curBoardingId, newAlightId, newFare);
  };

  return (
    <section className="mb-5 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
          <MapPin size={16} weight="fill" className="text-primary-500" />
          <span>Choose your boarding &amp; drop-off stops</span>
        </div>
        <span className="tabular-nums text-xs font-bold text-primary-600 dark:text-primary-400">
          {formatXAF(segmentFare, locale)} / seat
        </span>
      </div>

      <div className="mt-3.5 space-y-3">
        {/* Board at */}
        <div>
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Board at
          </div>
          <div className="flex flex-wrap gap-1.5">
            {stops.slice(0, stops.length - 1).map((stop, idx) => {
              const active = idx === boardingIdx;
              return (
                <button
                  key={stop.id ?? `b-${idx}`}
                  type="button"
                  onClick={() => handleSelectBoarding(idx)}
                  className={cn(
                    "min-h-[36px] rounded-lg border px-3 text-xs font-semibold transition-colors",
                    active
                      ? "border-primary-500 bg-primary-500 text-white shadow-2xs"
                      : "border-border bg-background text-foreground hover:border-primary-300 hover:bg-muted"
                  )}
                >
                  {stop.station} ({stop.time})
                </button>
              );
            })}
          </div>
        </div>

        {/* Alight at */}
        <div>
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Alight at
          </div>
          <div className="flex flex-wrap gap-1.5">
            {stops.slice(1).map((stop, relIdx) => {
              const idx = relIdx + 1;
              const disabled = idx <= boardingIdx;
              const active = idx === alightingIdx;
              return (
                <button
                  key={stop.id ?? `a-${idx}`}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectAlighting(idx)}
                  className={cn(
                    "min-h-[36px] rounded-lg border px-3 text-xs font-semibold transition-colors",
                    active
                      ? "border-primary-500 bg-primary-500 text-white shadow-2xs"
                      : disabled
                      ? "cursor-not-allowed border-border/50 bg-muted/40 text-muted-foreground/50"
                      : "border-border bg-background text-foreground hover:border-primary-300 hover:bg-muted"
                  )}
                >
                  {stop.station} ({stop.time})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Resolved segment summary */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          <span>{boardingStop.station}</span>
          <ArrowRight size={13} weight="bold" className="text-primary-500" />
          <span>{alightingStop.station}</span>
        </span>
        <span className="text-muted-foreground">
          {stopsBetween === 0
            ? "Direct"
            : `${stopsBetween} stop${stopsBetween > 1 ? "s" : ""} in between`}
        </span>
      </div>
    </section>
  );
}
