"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { CALENDAR_DAYS } from "@/features/trips/api/trips.service";
import {
  STRIP_LENGTH,
  clampStripStart,
  stripDaysFrom,
  stripStartAround,
} from "@/features/trips/lib/results";
import type { DatePrice } from "@/lib/types";
import { addDaysISO, cn, formatDate, formatXAF, getTodayISO } from "@/lib/utils";

function StripArrow({
  direction,
  disabled,
  onClick,
}: {
  direction: "previous" | "next";
  disabled: boolean;
  onClick: () => void;
}) {
  const t = useTranslations("search");
  const Icon = direction === "previous" ? CaretLeft : CaretRight;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={t(direction === "previous" ? "previousWeek" : "nextWeek")}
      className="flex h-14 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:border-primary-300 hover:text-foreground disabled:opacity-35"
    >
      <Icon size={16} weight="bold" aria-hidden="true" />
    </button>
  );
}

function DayButton({
  day,
  price,
  isSelected,
  isLowest,
  isLoading,
  isEmpty,
  onSelect,
  onPrefetch,
}: {
  day: string;
  price: number | undefined;
  isSelected: boolean;
  isLowest: boolean;
  isLoading: boolean;
  isEmpty: boolean;
  onSelect: () => void;
  onPrefetch: () => void;
}) {
  const t = useTranslations("search");
  const locale = useLocale();
  const prefetch = isSelected || isEmpty ? undefined : onPrefetch;

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onSelect}
      onMouseEnter={prefetch}
      onFocus={prefetch}
      className={cn(
        "flex min-h-[58px] flex-col items-center justify-center rounded-lg border px-2.5 py-1.5 text-center font-date transition-[color,background-color,border-color,translate,scale] duration-200 motion-reduce:transition-none",
        isSelected
          ? "z-[1] -translate-y-0.5 scale-[1.03] border-primary-500 bg-primary-500 text-white shadow-md motion-reduce:translate-none motion-reduce:scale-none"
          : "border-border bg-card text-foreground shadow-xs hover:border-primary-300 hover:bg-muted/40",
        isEmpty && !isSelected && "opacity-60"
      )}
    >
      <span
        className={cn(
          "text-[13px] font-medium",
          isSelected ? "text-white" : "text-muted-foreground"
        )}
      >
        {formatDate(day, locale)}
      </span>
      <span
        className={cn(
          "tabular-nums mt-0.5 inline-flex h-5 items-center gap-1 text-[13px] font-medium",
          isSelected
            ? "text-white"
            : isLowest
              ? "text-emerald-600 dark:text-emerald-400"
              : price === undefined
                ? "text-muted-foreground"
                : "text-foreground"
        )}
      >
        {isLoading ? (
          <span
            aria-hidden="true"
            className={cn(
              "h-3 w-14 animate-pulse rounded",
              isSelected ? "bg-white/30" : "bg-muted"
            )}
          />
        ) : price !== undefined ? (
          <>
            {isLowest && !isSelected && (
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            )}
            {formatXAF(price, locale)}
            {isLowest && <span className="sr-only">{t("lowestPrice")}</span>}
          </>
        ) : isEmpty ? (
          <span className="text-xs">{t("noBuses")}</span>
        ) : (
          "—"
        )}
      </span>
    </button>
  );
}

export function DatePriceStrip({
  selectedDay,
  minDay,
  datePrices,
  isLoading,
  onSelect,
  onPrefetch,
}: {
  selectedDay: string;
  minDay: string;
  datePrices: DatePrice[] | undefined;
  isLoading: boolean;
  onSelect: (day: string) => void;
  onPrefetch: (day: string) => void;
}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const lastKnownDay = addDaysISO(getTodayISO(), CALENDAR_DAYS - 1);
  const maxDay = selectedDay > lastKnownDay ? selectedDay : lastKnownDay;

  const [view, setView] = useState(() => ({
    selectedDay,
    minDay,
    start: stripStartAround(selectedDay, minDay, maxDay),
  }));
  if (view.selectedDay !== selectedDay || view.minDay !== minDay) {
    const visible =
      selectedDay >= view.start && selectedDay < addDaysISO(view.start, STRIP_LENGTH);
    setView({
      selectedDay,
      minDay,
      start:
        visible && view.minDay === minDay
          ? clampStripStart(view.start, minDay, maxDay)
          : stripStartAround(selectedDay, minDay, maxDay),
    });
  }

  const days = useMemo(() => stripDaysFrom(view.start), [view.start]);
  const priceByDate = useMemo(
    () => new Map((datePrices ?? []).map((entry) => [entry.date, entry.lowestPriceMinor])),
    [datePrices]
  );
  const prices = days.flatMap((day) => {
    const price = priceByDate.get(day);
    return price === undefined ? [] : [price];
  });
  const lowestPrice = new Set(prices).size > 1 ? Math.min(...prices) : null;

  const page = (offset: number) =>
    setView((current) => ({
      ...current,
      start: clampStripStart(addDaysISO(current.start, offset), minDay, maxDay),
    }));

  // The strip overflows on phones: keep the chosen day in view.
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const center = () => {
      const day = strip.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!day) {
        strip.scrollLeft = 0;
        return;
      }
      const offset = day.getBoundingClientRect().left - strip.getBoundingClientRect().left;
      strip.scrollLeft += offset - (strip.clientWidth - day.clientWidth) / 2;
    };
    // Also runs once the page is shown: before that the strip has no size.
    const observer = new ResizeObserver(center);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [selectedDay, view.start]);

  return (
    <div className="mb-5 flex items-center gap-1.5">
      <StripArrow
        direction="previous"
        disabled={view.start <= minDay}
        onClick={() => page(-STRIP_LENGTH)}
      />

      <div
        ref={stripRef}
        className="no-scrollbar grid flex-1 auto-cols-[minmax(124px,1fr)] grid-flow-col gap-2 overflow-x-auto px-1 py-1.5"
      >
        {days.map((day) => {
          const price = priceByDate.get(day);
          return (
            <DayButton
              key={day}
              day={day}
              price={price}
              isSelected={day === selectedDay}
              isLowest={price !== undefined && price === lowestPrice}
              isLoading={isLoading}
              isEmpty={Boolean(datePrices) && price === undefined && day <= lastKnownDay}
              onSelect={() => onSelect(day)}
              onPrefetch={() => onPrefetch(day)}
            />
          );
        })}
      </div>

      <StripArrow
        direction="next"
        disabled={days[STRIP_LENGTH - 1] >= maxDay}
        onClick={() => page(STRIP_LENGTH)}
      />
    </div>
  );
}
