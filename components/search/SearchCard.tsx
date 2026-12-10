"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowsLeftRight,
  CalendarBlank,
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
import { cn, formatDate, getTodayISO } from "@/lib/utils";

interface SearchCardProps {
  cities: City[];
  initialFrom?: string;
  initialTo?: string;
  initialDate?: string;
  initialPax?: number;
  variant?: "hero" | "compact";
  onSearchSubmit?: (params: {
    from: string;
    to: string;
    date: string;
    pax: number;
  }) => void;
}

export function SearchCard({
  cities,
  initialFrom = "douala",
  initialTo = "yaounde",
  initialDate,
  initialPax = 1,
  variant = "hero",
  onSearchSubmit,
}: SearchCardProps) {
  const t = useTranslations("home");
  const locale = useLocale();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { recentSearches, addRecentSearch } = useBookingStore();

  const [tripType, setTripType] = useState<"one-way" | "round-trip">("one-way");
  const [flexible, setFlexible] = useState(false);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [date, setDate] = useState(initialDate || getTodayISO());
  const [pax, setPax] = useState(initialPax);
  const [swapCount, setSwapCount] = useState(0);

  const [dateOpen, setDateOpen] = useState(false);
  const [paxOpen, setPaxOpen] = useState(false);

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
    setSwapCount((c) => c + 1);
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

    if (onSearchSubmit) {
      onSearchSubmit({ from, to, date, pax });
      return;
    }

    const qs = new URLSearchParams({
      from,
      to,
      date,
      pax: String(pax),
      ...(flexible ? { flex: "1" } : {}),
    });
    router.push(`/${locale}/search?${qs.toString()}`);
  };

  const selectedDateObj = new Date(`${date}T12:00:00`);
  const todayObj = new Date();
  todayObj.setHours(0, 0, 0, 0);

  const calendarContent = (
    <div className="p-2">
      <DayPicker
        mode="single"
        selected={selectedDateObj}
        disabled={{ before: todayObj }}
        onSelect={(day) => {
          if (day) {
            const y = day.getFullYear();
            const m = String(day.getMonth() + 1).padStart(2, "0");
            const d = String(day.getDate()).padStart(2, "0");
            setDate(`${y}-${m}-${d}`);
            setDateOpen(false);
          }
        }}
        className="mx-auto text-sm"
        classNames={{
          months: "flex flex-col",
          month_caption: "flex justify-center py-2 font-heading font-bold text-foreground",
          nav: "flex items-center justify-between px-2",
          button_previous:
            "inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-muted",
          button_next:
            "inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-muted",
          weekdays: "grid grid-cols-7 text-center text-xs text-muted-foreground mb-1",
          week: "grid grid-cols-7 gap-1",
          day: "flex h-10 w-10 items-center justify-center rounded-xl text-sm font-medium transition-colors hover:bg-primary-50 dark:hover:bg-primary-950/60",
          selected: "!bg-primary-500 !text-white font-bold",
          today: "border border-primary-400 text-primary-600 dark:text-primary-400",
          disabled: "opacity-35 pointer-events-none",
        }}
      />
    </div>
  );

  const paxContent = (
    <div className="flex items-center justify-between gap-4 p-4">
      <div>
        <div className="text-sm font-semibold text-foreground">{t("passengers")}</div>
        <div className="text-xs text-muted-foreground">Max 6 per booking</div>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setPax((p) => Math.max(1, p - 1))}
          disabled={pax <= 1}
          aria-label="Decrease passengers"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:bg-muted disabled:opacity-40"
        >
          <Minus size={18} weight="bold" />
        </button>
        <span className="tabular-nums w-6 text-center text-base font-bold text-foreground">
          {pax}
        </span>
        <button
          type="button"
          onClick={() => setPax((p) => Math.min(6, p + 1))}
          disabled={pax >= 6}
          aria-label="Increase passengers"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:bg-muted disabled:opacity-40"
        >
          <Plus size={18} weight="bold" />
        </button>
      </div>
    </div>
  );

  const isCompact = variant === "compact";

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "w-full rounded-2xl border border-border bg-card text-card-foreground",
        isCompact ? "p-3 shadow-sm" : "p-4 shadow-xl sm:p-6"
      )}
    >
      {/* Top Toggles (Hero only) */}
      {!isCompact && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-muted p-1">
            {(["one-way", "round-trip"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTripType(type)}
                className={cn(
                  "min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm",
                  tripType === type
                    ? "bg-card text-primary-600 shadow-xs dark:text-primary-400"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {type === "one-way" ? t("oneWay") : t("roundTrip")}
              </button>
            ))}
          </div>

          <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground sm:text-sm">
            <input
              type="checkbox"
              checked={flexible}
              onChange={(e) => setFlexible(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary-500"
            />
            <span>{t("flexibleDates")}</span>
          </label>
        </div>
      )}

      {/* Main Search Grid */}
      <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-[1fr_auto_1fr_0.9fr_0.8fr_auto] lg:items-center">
        <CityCombobox
          label={t("from")}
          placeholder={t("fromPlaceholder")}
          cities={cities}
          value={from}
          excludeCityId={to}
          onChange={setFrom}
          compact={isCompact}
        />

        {/* Swap Button */}
        <div className="flex justify-center lg:mx-0">
          <motion.button
            type="button"
            onClick={handleSwap}
            aria-label={t("swap")}
            animate={prefersReducedMotion ? undefined : { rotate: swapCount * 180 }}
            transition={{ duration: 0.22 }}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background text-primary-600 shadow-xs transition-colors hover:bg-primary-50 dark:text-primary-400 dark:hover:bg-primary-950/60"
          >
            <ArrowsLeftRight size={18} weight="bold" aria-hidden="true" />
          </motion.button>
        </div>

        <CityCombobox
          label={t("to")}
          placeholder={t("toPlaceholder")}
          cities={cities}
          value={to}
          excludeCityId={from}
          onChange={setTo}
          compact={isCompact}
        />

        {/* Date Picker */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setDateOpen((o) => !o)}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl border border-border bg-background text-left transition-colors hover:border-primary-400",
              isCompact ? "min-h-[48px] px-3 py-2" : "min-h-[58px] px-3.5 py-2.5"
            )}
          >
            <CalendarBlank
              size={20}
              weight="duotone"
              className="shrink-0 text-primary-500"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {t("date")}
              </div>
              <div className="tabular-nums truncate text-sm font-semibold text-foreground sm:text-base">
                {formatDate(date, locale)}
              </div>
            </div>
          </button>

          {dateOpen && (
            <>
              <div
                className="fixed inset-0 z-40 hidden md:block"
                onClick={() => setDateOpen(false)}
              />
              <div className="absolute right-0 top-full z-50 mt-2 hidden rounded-2xl border border-border bg-popover p-2 shadow-xl md:block">
                {calendarContent}
              </div>
            </>
          )}

          <div className="md:hidden">
            <Drawer.Root open={dateOpen} onOpenChange={setDateOpen}>
              <Drawer.Portal>
                <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
                <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 rounded-t-2xl bg-popover p-4 shadow-2xl">
                  <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-neutral-300 dark:bg-neutral-700" />
                  <Drawer.Title className="mb-2 text-center font-heading text-base font-bold text-foreground">
                    {t("date")}
                  </Drawer.Title>
                  {calendarContent}
                </Drawer.Content>
              </Drawer.Portal>
            </Drawer.Root>
          </div>
        </div>

        {/* Passengers */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setPaxOpen((o) => !o)}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl border border-border bg-background text-left transition-colors hover:border-primary-400",
              isCompact ? "min-h-[48px] px-3 py-2" : "min-h-[58px] px-3.5 py-2.5"
            )}
          >
            <Users
              size={20}
              weight="duotone"
              className="shrink-0 text-primary-500"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {t("passengers")}
              </div>
              <div className="truncate text-sm font-semibold text-foreground sm:text-base">
                {pax === 1 ? t("passengerSingular") : t("passengerPlural", { count: pax })}
              </div>
            </div>
          </button>

          {paxOpen && (
            <>
              <div
                className="fixed inset-0 z-40 hidden md:block"
                onClick={() => setPaxOpen(false)}
              />
              <div className="absolute right-0 top-full z-50 mt-2 hidden w-72 rounded-2xl border border-border bg-popover shadow-xl md:block">
                {paxContent}
              </div>
            </>
          )}

          <div className="md:hidden">
            <Drawer.Root open={paxOpen} onOpenChange={setPaxOpen}>
              <Drawer.Portal>
                <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
                <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 rounded-t-2xl bg-popover p-4 shadow-2xl">
                  <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-neutral-300 dark:bg-neutral-700" />
                  <Drawer.Title className="mb-2 font-heading text-base font-bold text-foreground">
                    {t("passengers")}
                  </Drawer.Title>
                  {paxContent}
                </Drawer.Content>
              </Drawer.Portal>
            </Drawer.Root>
          </div>
        </div>

        {/* Search CTA */}
        <button
          type="submit"
          className={cn(
            "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-6 font-semibold text-white shadow-sm transition-colors hover:bg-primary-600 active:scale-[0.99] lg:w-auto",
            isCompact ? "min-h-[48px] text-sm" : "min-h-[58px] text-base"
          )}
        >
          <MagnifyingGlass size={20} weight="bold" aria-hidden="true" />
          <span>{t("searchCta")}</span>
        </button>
      </div>

      {/* Recent Searches (Hero only) */}
      {!isCompact && recentSearches.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <ClockCounterClockwise size={14} />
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
              className="rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary-300 hover:bg-primary-50 dark:hover:bg-primary-950/60"
            >
              {s.fromName} → {s.toName}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
