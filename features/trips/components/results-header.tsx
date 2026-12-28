"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, LockSimple } from "@phosphor-icons/react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  SORT_LABEL_KEYS,
  SORT_OPTIONS,
  isSortOption,
} from "@/features/trips/constants";
import type { City } from "@/lib/types";
import { cn, formatDate, formatDuration, formatXAF } from "@/lib/utils";

const PAYMENT_LOGOS = [
  { src: "/images/payments/mtn.png", alt: "MTN Mobile Money", width: 44, className: "h-5" },
  { src: "/images/payments/orange.png", alt: "Orange Money", width: 44, className: "h-5" },
  { src: "/images/payments/visa.png", alt: "Visa", width: 40, className: "h-4" },
  {
    src: "/images/payments/card.png",
    alt: "Debit and credit cards",
    width: 28,
    className: "h-5",
  },
];

export function shortDay(day: string, locale: string) {
  return formatDate(day, locale, { weekday: "short", day: "numeric", month: "short" });
}

export function PaymentTrustStrip() {
  const t = useTranslations("search");
  return (
    <div className="mx-auto mt-3 flex max-w-6xl flex-wrap items-center justify-center gap-3 px-4 text-sm text-muted-foreground sm:px-6 lg:px-8">
      <span className="inline-flex items-center gap-1.5 font-medium">
        <LockSimple size={13} weight="fill" className="text-emerald-600" />
        {t("paySecurely")}
      </span>
      <div className="flex items-center gap-3">
        {PAYMENT_LOGOS.map((logo) => (
          <Image
            key={logo.src}
            src={logo.src}
            alt={logo.alt}
            width={logo.width}
            height={20}
            className={cn(logo.className, "w-auto object-contain")}
          />
        ))}
      </div>
    </div>
  );
}

export function RoundTripLegs({
  from,
  to,
  date,
  returnDate,
  isReturnLeg,
  onSwitch,
}: {
  from: City;
  to: City;
  date: string;
  returnDate: string;
  isReturnLeg: boolean;
  onSwitch: (leg: "out" | "return") => void;
}) {
  const t = useTranslations("search");
  const tHome = useTranslations("home");
  const locale = useLocale();
  const legs = [
    { key: "out", label: t("outboundLeg"), a: from, b: to, day: date },
    { key: "return", label: t("returnLeg"), a: to, b: from, day: returnDate },
  ] as const;

  return (
    <div
      role="tablist"
      aria-label={tHome("roundTrip")}
      className="mb-4 grid grid-cols-2 gap-2"
    >
      {legs.map((leg, index) => {
        const active = (leg.key === "return") === isReturnLeg;
        return (
          <button
            key={leg.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSwitch(leg.key)}
            className={cn(
              "min-h-[56px] rounded-lg border px-3 py-2 text-left transition-colors",
              active
                ? "border-primary-500 bg-primary-50 dark:bg-primary-950/60"
                : "border-border bg-card hover:bg-muted/40"
            )}
          >
            <span
              className={cn(
                "block text-xs font-medium uppercase tracking-wide",
                active ? "text-primary-700 dark:text-primary-300" : "text-muted-foreground"
              )}
            >
              {index + 1}. {leg.label}
            </span>
            <span className="mt-0.5 flex min-w-0 items-center gap-1 truncate text-sm font-medium text-foreground">
              <span className="truncate">{leg.a.name}</span>
              <ArrowRight size={12} weight="bold" className="shrink-0" aria-hidden="true" />
              <span className="truncate">{leg.b.name}</span>
            </span>
            <span className="block font-date text-xs text-muted-foreground">
              {shortDay(leg.day, locale)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function ResultsHeading({
  from,
  to,
  dateLabel,
  pax,
  isRoundTrip,
  isLoading,
  isFetching,
  count,
}: {
  from: City;
  to: City;
  dateLabel: string;
  pax: number;
  isRoundTrip: boolean;
  isLoading: boolean;
  isFetching: boolean;
  count: number;
}) {
  const t = useTranslations("search");
  const tHome = useTranslations("home");
  const passengers =
    pax === 1 ? tHome("passengerSingular") : tHome("passengerPlural", { count: pax });
  const status = isLoading
    ? t("searching")
    : isFetching
      ? t("updating")
      : t("resultsCount", { count });

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="font-heading text-xl font-medium text-foreground sm:text-2xl">
          {from.name} → {to.name}
        </h1>
        <p className="mt-0.5 font-date text-[13px] text-muted-foreground">
          {dateLabel} · {passengers} · {isRoundTrip ? tHome("roundTrip") : tHome("oneWay")}
        </p>
      </div>
      <span
        aria-live="polite"
        className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-xs"
      >
        {isLoading || isFetching ? <Spinner size="sm" label={status} /> : null}
        {status}
      </span>
    </div>
  );
}

export function ResultsSort({
  sort,
  onSortChange,
  isLoading,
  cheapestPrice,
  fastestDuration,
}: {
  sort: string;
  onSortChange: (sort: string) => void;
  isLoading: boolean;
  cheapestPrice?: number;
  fastestDuration?: number;
}) {
  const t = useTranslations("search");
  const locale = useLocale();
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {isLoading ? (
        <Skeleton className="h-11 w-full rounded-lg sm:w-56" />
      ) : (
        <Select
          value={sort}
          onValueChange={(value) => {
            if (isSortOption(value)) onSortChange(value);
          }}
        >
          <SelectTrigger className="h-11 w-full rounded-lg bg-card sm:w-56">
            <SelectValue placeholder={t("sortBest")} />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option} value={option}>
                {t(SORT_LABEL_KEYS[option])}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <div className="hidden flex-wrap gap-2 text-sm text-muted-foreground sm:flex">
        {sort === "cheapest" && cheapestPrice !== undefined && (
          <span>{formatXAF(cheapestPrice, locale)}</span>
        )}
        {sort === "fastest" && fastestDuration !== undefined && (
          <span>{formatDuration(fastestDuration, locale)}</span>
        )}
      </div>
    </div>
  );
}
