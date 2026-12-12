"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowsLeftRight,
  CalendarBlank,
  CaretDown,
  MagnifyingGlass,
  Minus,
  Plus,
  Users,
  ClockCounterClockwise,
} from "@phosphor-icons/react";
import { DayPicker } from "react-day-picker";
import { Drawer } from "vaul";
import { CityCombobox } from "@/components/search/CityCombobox";
import { useBookingStore } from "@/store/booking";
import type { City } from "@/lib/types";
import { addDaysISO, cn, formatDate, getTodayISO } from "@/lib/utils";

interface SearchCardProps {
  cities: City[];
  initialFrom?: string;
  initialTo?: string;
  initialDate?: string;
  initialReturnDate?: string;
  initialTripType?: "one-way" | "round-trip";
  initialPax?: number;
  variant?: "hero" | "compact";
  onSearchSubmit?: (params: {
    from: string;
    to: string;
    date: string;
    returnDate?: string;
    tripType: "one-way" | "round-trip";
    pax: number;
  }) => void;
}

export function SearchCard({
  cities,
  initialFrom,
  initialTo,
  initialDate,
  initialReturnDate,
  initialTripType = "one-way",
  initialPax = 1,
  variant = "hero",
  onSearchSubmit,
}: SearchCardProps) {
  const t = useTranslations("home");
  const locale = useLocale();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { recentSearches, addRecentSearch } = useBookingStore();

  const fallbackFrom = cities[0]?.id ?? "";
  const fallbackTo =
    cities.find((c) => c.id !== fallbackFrom)?.id ?? cities[1]?.id ?? "";
  const resolvedInitialFrom = initialFrom || fallbackFrom;
  const resolvedInitialTo = initialTo || fallbackTo;

  const [isDesktop, setIsDesktop] = useState(false);
  const [tripType, setTripType] = useState<"one-way" | "round-trip">(initialTripType);
  const [flexible, setFlexible] = useState(false);
  const [from, setFrom] = useState(resolvedInitialFrom);
  const [to, setTo] = useState(resolvedInitialTo);
  const [date, setDate] = useState(initialDate || getTodayISO());
  const [returnDate, setReturnDate] = useState(
    initialReturnDate || addDaysISO(initialDate || getTodayISO(), 2)
  );
  const [pax, setPax] = useState(initialPax);
  const [swapCount, setSwapCount] = useState(0);

  const [activeCalendar, setActiveCalendar] = useState<"depart" | "return" | null>(null);
  const [paxOpen, setPaxOpen] = useState(false);

  useEffect(() => {
    setFrom(resolvedInitialFrom);
  }, [resolvedInitialFrom]);

  useEffect(() => {
    setTo(resolvedInitialTo);
  }, [resolvedInitialTo]);

  useEffect(() => {
    if (initialDate) setDate(initialDate);
  }, [initialDate]);

  useEffect(() => {
    if (initialReturnDate) setReturnDate(initialReturnDate);
  }, [initialReturnDate]);

  useEffect(() => {
    setTripType(initialTripType);
  }, [initialTripType]);

  useEffect(() => {
    setPax(initialPax);
  }, [initialPax]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
    setSwapCount((c) => c + 1);
  };

  const toIsoDay = (day: Date) => {
    const y = day.getFullYear();
    const m = String(day.getMonth() + 1).padStart(2, "0");
    const d = String(day.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const handleSelectSingleDate = (day: Date | undefined) => {
    if (!day) return;
    const iso = toIsoDay(day);
    setDate(iso);
    if (returnDate < iso) {
      setReturnDate(addDaysISO(iso, 2));
    }
    setActiveCalendar(null);
  };

  const handleSelectRangeDate = (
    range: { from?: Date; to?: Date } | undefined,
    selectedDay: Date
  ) => {
    const clickedIso = toIsoDay(selectedDay);
    if (activeCalendar === "depart") {
      setDate(clickedIso);
      if (returnDate < clickedIso) {
        setReturnDate(addDaysISO(clickedIso, 2));
      }
      // Automatically prompt user to pick return date
      setActiveCalendar("return");
      return;
    }

    // Picking return date
    if (clickedIso < date) {
      // User clicked an earlier day -> treat as new departure date and keep asking for return
      setDate(clickedIso);
      setActiveCalendar("return");
      return;
    }

    setReturnDate(range?.to ? toIsoDay(range.to) : clickedIso);
    setActiveCalendar(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fromCity = cities.find((c) => c.id === from);
    const toCity = cities.find((c) => c.id === to);
    if (fromCity && toCity) {
      addRecentSearch({
        from,
        fromName: fromCity.name,
        to,
        toName: toCity.name,
        date,
        pax,
      });
    }

    const effectiveReturn = tripType === "round-trip" ? returnDate : undefined;

    if (onSearchSubmit) {
      onSearchSubmit({
        from,
        to,
        date,
        returnDate: effectiveReturn,
        tripType,
        pax,
      });
      return;
    }

    const qs = new URLSearchParams({
      from,
      to,
      date,
      pax: String(pax),
      tripType,
      ...(effectiveReturn ? { returnDate: effectiveReturn } : {}),
      ...(flexible ? { flex: "1" } : {}),
    });
    router.push(`/${locale}/search?${qs.toString()}`);
  };

  const todayObj = new Date();
  todayObj.setHours(0, 0, 0, 0);
  const departObj = new Date(`${date}T12:00:00`);
  const returnObj = new Date(`${returnDate}T12:00:00`);

  const dayPickerClassNames = {
    months: "flex flex-col",
    month_caption:
      "flex justify-center py-1.5 font-heading text-sm font-bold text-foreground",
    nav: "flex items-center justify-between px-1",
    button_previous:
      "inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted",
    button_next:
      "inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted",
    weekdays:
      "grid grid-cols-7 text-center text-[11px] text-muted-foreground mb-1",
    week: "grid grid-cols-7 gap-0.5",
    day: "flex h-8 w-8 items-center justify-center rounded-md text-xs font-medium transition-colors hover:bg-primary-50 dark:hover:bg-primary-950/60",
    selected: "!bg-primary-500 !text-white font-bold",
    range_start: "!bg-primary-500 !text-white font-bold rounded-l-md",
    range_end: "!bg-primary-500 !text-white font-bold rounded-r-md",
    range_middle:
      "!bg-primary-100 !text-primary-900 dark:!bg-primary-950/70 dark:!text-primary-200 rounded-none",
    today: "border border-primary-400 text-primary-600 dark:text-primary-400",
    disabled: "opacity-35 pointer-events-none",
  };

  const calendarContent = (
    <div className="p-2">
      <div className="mb-1.5 flex items-center justify-between px-1 text-xs font-semibold">
        <span className="text-primary-600 dark:text-primary-400">
          {tripType === "round-trip"
            ? activeCalendar === "return"
              ? "Select return date"
              : "Select departure date"
            : t("date")}
        </span>
        {tripType === "round-trip" && (
          <span className="tabular-nums text-[11px] text-muted-foreground">
            {formatDate(date, locale, { day: "numeric", month: "short" })}
            {returnDate >= date
              ? ` → ${formatDate(returnDate, locale, { day: "numeric", month: "short" })}`
              : ""}
          </span>
        )}
      </div>

      {tripType === "round-trip" ? (
        <DayPicker
          mode="range"
          selected={{
            from: departObj,
            to: activeCalendar === "return" ? undefined : returnObj,
          }}
          disabled={{ before: todayObj }}
          onSelect={handleSelectRangeDate}
          className="mx-auto text-xs"
          classNames={dayPickerClassNames}
        />
      ) : (
        <DayPicker
          mode="single"
          selected={departObj}
          disabled={{ before: todayObj }}
          onSelect={handleSelectSingleDate}
          className="mx-auto text-xs"
          classNames={dayPickerClassNames}
        />
      )}
    </div>
  );

  const paxContent = (
    <div className="flex items-center justify-between gap-4 p-3.5">
      <div>
        <div className="text-sm font-semibold text-foreground">{t("passengers")}</div>
        <div className="text-xs text-muted-foreground">Max 6 per booking</div>
      </div>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setPax((p) => Math.max(1, p - 1))}
          disabled={pax <= 1}
          aria-label="Decrease passengers"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:bg-muted disabled:opacity-40"
        >
          <Minus size={15} weight="bold" />
        </button>
        <span className="tabular-nums w-5 text-center text-sm font-bold text-foreground">
          {pax}
        </span>
        <button
          type="button"
          onClick={() => setPax((p) => Math.min(6, p + 1))}
          disabled={pax >= 6}
          aria-label="Increase passengers"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:bg-muted disabled:opacity-40"
        >
          <Plus size={15} weight="bold" />
        </button>
      </div>
    </div>
  );

  const isCompact = variant === "compact";

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "relative w-full rounded-xl border border-border bg-card text-card-foreground",
        isCompact ? "p-2.5 shadow-xs" : "p-4 pb-8 shadow-lg md:px-6 md:pb-9 md:pt-4"
      )}
    >
      {/* Google Flights-Style Top Utility Row: Trip Type, Passengers, Flexible Dates */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Trip Type Switcher */}
          <div className="inline-flex rounded-lg bg-muted p-0.5">
            {(["one-way", "round-trip"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setTripType(type);
                  if (type === "round-trip" && returnDate < date) {
                    setReturnDate(addDaysISO(date, 2));
                  }
                }}
                className={cn(
                  "min-h-[30px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                  tripType === type
                    ? "bg-card text-primary-600 shadow-xs dark:text-primary-400"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {type === "one-way" ? t("oneWay") : t("roundTrip")}
              </button>
            ))}
          </div>

          {/* Inline Passenger Selector (Google Flights style) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setPaxOpen((o) => !o)}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <Users size={15} weight="regular" className="text-muted-foreground" />
              <span>
                {pax === 1 ? t("passengerSingular") : t("passengerPlural", { count: pax })}
              </span>
              <CaretDown
                size={12}
                weight="bold"
                className={cn(
                  "text-muted-foreground transition-transform",
                  paxOpen && "rotate-180"
                )}
              />
            </button>

            {isDesktop && paxOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setPaxOpen(false)}
                />
                <div className="absolute left-0 top-full z-50 mt-1.5 w-64 rounded-lg border border-border bg-popover shadow-xl">
                  {paxContent}
                </div>
              </>
            )}

            {!isDesktop && (
              <Drawer.Root open={paxOpen} onOpenChange={setPaxOpen}>
                <Drawer.Portal>
                  <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
                  <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 rounded-t-xl bg-popover p-4 shadow-2xl">
                    <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" />
                    <Drawer.Title className="mb-2 font-heading text-sm font-bold text-foreground">
                      {t("passengers")}
                    </Drawer.Title>
                    {paxContent}
                  </Drawer.Content>
                </Drawer.Portal>
              </Drawer.Root>
            )}
          </div>
        </div>

        {!isCompact && (
          <label className="inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <input
              type="checkbox"
              checked={flexible}
              onChange={(e) => setFlexible(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-border accent-primary-500"
            />
            <span>{t("flexibleDates")}</span>
          </label>
        )}
      </div>

      {/* Main Input Row: [From ⇄ To] + [Departure | Return] (+ compact CTA) */}
      <div
        className={cn(
          "grid grid-cols-1 gap-2.5",
          isCompact
            ? "lg:grid-cols-[1.2fr_1fr_auto] lg:items-center"
            : "lg:grid-cols-[1.15fr_1fr] lg:items-center"
        )}
      >
        {/* From / Swap / To Group */}
        <div className="relative grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2">
          <CityCombobox
            label={t("from")}
            placeholder={t("fromPlaceholder")}
            cities={cities}
            value={from}
            excludeCityId={to}
            onChange={setFrom}
            compact={isCompact}
          />

          {/* Centered Overlapping Swap Button */}
          <motion.button
            type="button"
            onClick={handleSwap}
            aria-label={t("swap")}
            animate={prefersReducedMotion ? undefined : { rotate: swapCount * 180 }}
            transition={{ duration: 0.2 }}
            className="absolute left-1/2 top-1/2 z-10 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-primary-600 shadow-xs transition-colors hover:border-primary-300 hover:bg-primary-50 dark:text-primary-400 dark:hover:bg-primary-950/60"
          >
            <ArrowsLeftRight size={14} weight="bold" aria-hidden="true" />
          </motion.button>

          <CityCombobox
            label={t("to")}
            placeholder={t("toPlaceholder")}
            cities={cities}
            value={to}
            excludeCityId={from}
            onChange={setTo}
            compact={isCompact}
          />
        </div>

        {/* Departure & Return Dates Group */}
        <div className="relative grid grid-cols-2 gap-2">
          {/* Departure Date */}
          <button
            type="button"
            onClick={() =>
              setActiveCalendar(activeCalendar === "depart" ? null : "depart")
            }
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg border bg-background text-left transition-colors hover:border-primary-400",
              activeCalendar === "depart"
                ? "border-primary-500 ring-2 ring-primary-500/15"
                : "border-border",
              isCompact ? "min-h-[44px] px-3 py-1.5" : "min-h-[52px] px-3 py-2 md:min-h-[48px]"
            )}
          >
            <CalendarBlank
              size={18}
              weight="duotone"
              className="shrink-0 text-primary-500"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("date")}
              </div>
              <div className="tabular-nums truncate text-sm font-semibold text-foreground">
                {formatDate(date, locale)}
              </div>
            </div>
          </button>

          {/* Return Date (active if round-trip, or + Add return trigger if one-way) */}
          {tripType === "round-trip" ? (
            <button
              type="button"
              onClick={() =>
                setActiveCalendar(activeCalendar === "return" ? null : "return")
              }
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg border bg-background text-left transition-colors hover:border-primary-400",
                activeCalendar === "return"
                  ? "border-primary-500 ring-2 ring-primary-500/15"
                  : "border-border",
                isCompact ? "min-h-[44px] px-3 py-1.5" : "min-h-[52px] px-3 py-2 md:min-h-[48px]"
              )}
            >
              <CalendarBlank
                size={18}
                weight="duotone"
                className="shrink-0 text-primary-500"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("returnDate")}
                </div>
                <div className="tabular-nums truncate text-sm font-semibold text-foreground">
                  {formatDate(returnDate, locale)}
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setTripType("round-trip");
                if (returnDate < date) setReturnDate(addDaysISO(date, 2));
                setActiveCalendar("return");
              }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg border border-dashed border-border bg-background/60 text-left transition-colors hover:border-primary-400 hover:bg-primary-50/40 dark:hover:bg-primary-950/30",
                isCompact ? "min-h-[44px] px-3 py-1.5" : "min-h-[52px] px-3 py-2 md:min-h-[48px]"
              )}
            >
              <CalendarBlank
                size={18}
                weight="regular"
                className="shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("returnDate")}
                </div>
                <div className="truncate text-sm font-semibold text-primary-600 dark:text-primary-400">
                  + Add return
                </div>
              </div>
            </button>
          )}

          {/* Desktop Calendar Popover — anchored under active DATE (left-0) or RETURN (right-0) host */}
          {isDesktop && activeCalendar && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setActiveCalendar(null)}
              />
              <div
                className={cn(
                  "absolute top-full z-50 mt-1.5 w-[292px] rounded-xl border border-border bg-popover p-1.5 shadow-xl",
                  activeCalendar === "return" ? "right-0" : "left-0"
                )}
              >
                {calendarContent}
              </div>
            </>
          )}

          {/* Mobile Calendar Sheet */}
          {!isDesktop && (
            <Drawer.Root
              open={Boolean(activeCalendar)}
              onOpenChange={(o) => !o && setActiveCalendar(null)}
            >
              <Drawer.Portal>
                <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
                <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 rounded-t-xl bg-popover p-4 shadow-2xl">
                  <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" />
                  <Drawer.Title className="mb-2 text-center font-heading text-sm font-bold text-foreground">
                    {activeCalendar === "return" ? t("returnDate") : t("date")}
                  </Drawer.Title>
                  {calendarContent}
                </Drawer.Content>
              </Drawer.Portal>
            </Drawer.Root>
          )}
        </div>

        {/* Inline CTA for compact results bar */}
        {isCompact && (
          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-primary-500 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-primary-600 lg:w-auto"
          >
            <MagnifyingGlass size={16} weight="bold" aria-hidden="true" />
            <span>{t("searchCta")}</span>
          </button>
        )}
      </div>

      {/* Recent Searches (Hero only) */}
      {!isCompact && recentSearches.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-1">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <ClockCounterClockwise size={13} />
            {t("recentSearches")}:
          </span>
          {recentSearches.map((s) => (
            <button
              key={`${s.from}-${s.to}`}
              type="button"
              onClick={() =>
                router.push(
                  `/${locale}/search?from=${s.from}&to=${s.to}&date=${s.date}&pax=${s.pax}`
                )
              }
              className="rounded-md border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:border-primary-300 hover:bg-primary-50 dark:hover:bg-primary-950/60"
            >
              {s.fromName} → {s.toName}
            </button>
          ))}
        </div>
      )}

      {/* Google Flights Signature Floating Search Button on Hero */}
      {!isCompact && (
        <div className="mt-4 flex justify-center md:absolute md:bottom-0 md:left-1/2 md:mt-0 md:-translate-x-1/2 md:translate-y-1/2">
          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-primary-500 px-7 text-sm font-semibold text-white shadow-md transition-all hover:bg-primary-600 hover:shadow-lg active:scale-[0.98] md:w-auto"
          >
            <MagnifyingGlass size={17} weight="bold" aria-hidden="true" />
            <span>{t("searchCta")}</span>
          </button>
        </div>
      )}
    </form>
  );
}
