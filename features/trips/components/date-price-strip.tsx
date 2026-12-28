"use client";

import { useEffect, useMemo, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { stripDaysAround } from "@/features/trips/lib/results";
import type { DatePrice } from "@/lib/types";
import { addDaysISO, cn, formatDate, formatXAF } from "@/lib/utils";

const ARROW_CLASS =
  "flex h-14 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:border-primary-300 hover:text-foreground";

export function DatePriceStrip({
  selectedDay,
  minDay,
  datePrices,
  onSelect,
  onPrefetch,
}: {
  selectedDay: string;
  minDay: string;
  datePrices: DatePrice[] | undefined;
  onSelect: (day: string) => void;
  onPrefetch: (day: string) => void;
}) {
  const t = useTranslations("search");
  const locale = useLocale();
  const prefersReducedMotion = useReducedMotion();
  const stripRef = useRef<HTMLDivElement>(null);
  const days = useMemo(() => stripDaysAround(selectedDay, minDay), [selectedDay, minDay]);
  const priceByDate = useMemo(
    () => new Map((datePrices ?? []).map((entry) => [entry.date, entry.lowestPriceMinor])),
    [datePrices]
  );
  const pricedDays = days
    .map((day) => priceByDate.get(day))
    .filter((price): price is number => price !== undefined);
  const lowestPrice = pricedDays.length > 0 ? Math.min(...pricedDays) : null;

  // The strip overflows on phones: keep the chosen day in view.
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const center = () => {
      const day = strip.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!day) return;
      const offset = day.getBoundingClientRect().left - strip.getBoundingClientRect().left;
      strip.scrollLeft += offset - (strip.clientWidth - day.clientWidth) / 2;
    };
    // Also runs once the page is shown: before that the strip has no size.
    const observer = new ResizeObserver(center);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [selectedDay]);

  return (
    <div className="mb-6 flex items-center gap-2">
      <button
        type="button"
        disabled={selectedDay <= minDay}
        onClick={() => onSelect(addDaysISO(selectedDay, -1))}
        aria-label={t("previousDay")}
        className={cn(ARROW_CLASS, "disabled:opacity-35")}
      >
        <CaretLeft size={16} weight="bold" />
      </button>

      <div
        ref={stripRef}
        className="no-scrollbar grid flex-1 auto-cols-[minmax(124px,1fr)] grid-flow-col gap-2 overflow-x-auto py-0.5"
      >
        {days.map((day) => {
          const price = priceByDate.get(day);
          const isSelected = day === selectedDay;
          const isLowest = price !== undefined && price === lowestPrice;
          const prefetch = () => {
            if (!isSelected) onPrefetch(day);
          };
          return (
            <motion.button
              key={day}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(day)}
              onMouseEnter={prefetch}
              onFocus={prefetch}
              animate={
                prefersReducedMotion
                  ? undefined
                  : { scale: isSelected ? 1.04 : 1, y: isSelected ? -2 : 0 }
              }
              transition={{ duration: 0.18 }}
              className={cn(
                "flex min-h-[58px] flex-col items-center justify-center rounded-lg border px-2.5 py-1.5 text-center font-date transition-colors",
                isSelected
                  ? "z-[1] border-primary-500 bg-primary-500 text-white shadow-md"
                  : "border-border bg-card text-foreground shadow-xs hover:border-primary-300 hover:bg-muted/40"
              )}
            >
              <span
                className={cn(
                  "text-[13px] font-medium",
                  isSelected ? "text-white" : "text-muted-foreground"
                )}
              >
                {formatDate(day, locale, { weekday: "short" })},{" "}
                {formatDate(day, locale, { day: "numeric", month: "short" })}
              </span>
              <span
                className={cn(
                  "tabular-nums mt-0.5 inline-flex items-center gap-1 text-[13px] font-medium",
                  isSelected
                    ? "text-white"
                    : isLowest
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-foreground"
                )}
              >
                {isLowest && !isSelected && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                )}
                {price === undefined ? "—" : formatXAF(price, locale)}
              </span>
            </motion.button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onSelect(addDaysISO(selectedDay, 1))}
        aria-label={t("nextDay")}
        className={ARROW_CLASS}
      >
        <CaretRight size={16} weight="bold" />
      </button>
    </div>
  );
}
