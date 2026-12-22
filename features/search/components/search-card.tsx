"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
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
import { Drawer } from "vaul";
import { CityCombobox } from "@/components/search/CityCombobox";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { useAvailableDays } from "@/features/trips/hooks/use-available-days";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import {
  TRIP_TYPES,
  isTripType,
  type TripType,
} from "@/features/search/constants";
import { useCities } from "@/features/trips/hooks/use-cities";
import { prefetchSegmentSearch } from "@/features/trips/hooks/use-trips";
import { useBookingStore } from "@/store/booking";
import { useIsDesktop } from "@/lib/hooks/use-media-query";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import { cityIdForUrl, findCity } from "@/lib/cities";
import type { City } from "@/lib/types";
import { addDaysISO, cn, formatDate, getTodayISO } from "@/lib/utils";

/** Map URL slug / name / UUID → town UUID for the combobox value. */
function townIdFromParam(cities: City[], param?: string): string {
  if (!param) return "";
  return findCity(cities, param)?.id ?? param;
}

const TRIP_TYPE_LABEL_KEYS = {
  "one-way": "oneWay",
  "round-trip": "roundTrip",
} as const satisfies Record<TripType, string>;

const searchSchema = z
  .object({
    from: z.string().min(1, "Select origin city"),
    to: z.string().min(1, "Select destination city"),
    date: z.string().min(1, "Select departure date"),
    returnDate: z.string().optional(),
    tripType: z.enum(["one-way", "round-trip"]),
    pax: z.number().int().min(1).max(6),
    flexible: z.boolean(),
  })
  .refine((data) => data.from !== data.to, {
    message: "Origin and destination must differ",
    path: ["to"],
  })
  .refine(
    (data) =>
      data.tripType !== "round-trip" ||
      Boolean(data.returnDate && data.returnDate >= data.date),
    {
      message: "Return must be on or after departure",
      path: ["returnDate"],
    },
  );

type SearchValues = z.infer<typeof searchSchema>;

interface SearchCardProps {
  /** Optional SSR seed; client always loads towns via TanStack + axios. */
  cities?: City[];
  initialFrom?: string;
  initialTo?: string;
  initialDate?: string;
  initialReturnDate?: string;
  initialTripType?: TripType;
  initialPax?: number;
  variant?: "hero" | "compact";
  /** Full-bleed card chrome; form fields stay in max-w-6xl. */
  fullBleed?: boolean;
  onSearchSubmit?: (params: {
    from: string;
    to: string;
    date: string;
    returnDate?: string;
    tripType: TripType;
    pax: number;
  }) => void;
}

export function SearchCard({
  cities: initialCities = [],
  initialFrom,
  initialTo,
  initialDate,
  initialReturnDate,
  initialTripType = "one-way",
  initialPax = 1,
  variant = "hero",
  fullBleed = false,
  onSearchSubmit,
}: SearchCardProps) {
  const t = useTranslations("home");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();
  const { recentSearches, addRecentSearch } = useBookingStore();
  const storeHydrated = useBookingStoreHydrated();

  const { data: cities = initialCities } = useCities(initialCities);

  const fallbackFrom = cities[0]?.id ?? "";
  const fallbackTo =
    cities.find((c) => c.id !== fallbackFrom)?.id ?? cities[1]?.id ?? "";
  const resolvedInitialFrom =
    townIdFromParam(cities, initialFrom) || fallbackFrom;
  const resolvedInitialTo = townIdFromParam(cities, initialTo) || fallbackTo;
  const todayIso = getTodayISO();

  const isDesktop = useIsDesktop();
  const [isPending, startTransition] = useTransition();
  const [swapCount, setSwapCount] = useState(0);
  const [fromOpen, setFromOpen] = useState(false);
  const [toOpen, setToOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [returnPickerOpen, setReturnPickerOpen] = useState(false);
  const [paxOpen, setPaxOpen] = useState(false);

  /** Close current picker, then open the next with a short beat for animation. */
  const openNextField = (openNext: () => void) => {
    const delay = prefersReducedMotion ? 0 : 180;
    window.setTimeout(openNext, delay);
  };

  const form = useForm<SearchValues>({
    resolver: zodResolver(searchSchema),
    defaultValues: {
      from: resolvedInitialFrom,
      to: resolvedInitialTo,
      date: initialDate || todayIso,
      returnDate: initialReturnDate || addDaysISO(initialDate || todayIso, 2),
      tripType: initialTripType,
      pax: initialPax,
      flexible: false,
    },
  });

  const { control, handleSubmit, getValues, setValue, watch } = form;

  // When towns arrive from axios (after empty SSR), resolve slug → UUID and seed blanks.
  useEffect(() => {
    if (cities.length === 0) return;
    const currentFrom = getValues("from");
    const currentTo = getValues("to");

    const resolvedFrom =
      townIdFromParam(cities, currentFrom || initialFrom) || cities[0]?.id || "";
    if (resolvedFrom && resolvedFrom !== currentFrom) {
      setValue("from", resolvedFrom);
    } else if (!currentFrom && cities[0]?.id) {
      setValue("from", cities[0].id);
    }

    const fromForExclude = resolvedFrom || currentFrom || cities[0]?.id || "";
    const resolvedTo =
      townIdFromParam(cities, currentTo || initialTo) ||
      cities.find((c) => c.id !== fromForExclude)?.id ||
      cities[1]?.id ||
      "";
    if (resolvedTo && resolvedTo !== currentTo) {
      setValue("to", resolvedTo);
    }
  }, [cities, getValues, setValue, initialFrom, initialTo]);
  const tripType = watch("tripType");
  const from = watch("from");
  const to = watch("to");
  const date = watch("date");
  const returnDate = watch("returnDate") || addDaysISO(date, 2);
  const pax = watch("pax");

  // Availability calendars load as soon as the route is known, before any search.
  const samePlace = from === to;
  const departCalendar = useAvailableDays(
    samePlace ? "" : from,
    samePlace ? "" : to
  );
  const returnCalendar = useAvailableDays(
    samePlace || tripType !== "round-trip" ? "" : to,
    samePlace || tripType !== "round-trip" ? "" : from
  );

  // Warm trip search while the passenger finishes the form.
  useEffect(() => {
    if (!from || !to || !date || from === to) return;
    const handle = window.setTimeout(() => {
      void prefetchSegmentSearch(queryClient, from, to, date);
      void prefetchSegmentSearch(queryClient, from, to, addDaysISO(date, 1));
    }, 350);
    return () => window.clearTimeout(handle);
  }, [queryClient, from, to, date]);

  const handleSwap = () => {
    const currentFrom = getValues("from");
    const currentTo = getValues("to");
    setValue("from", currentTo, { shouldDirty: true });
    setValue("to", currentFrom, { shouldDirty: true });
    setSwapCount((c) => c + 1);
  };

  const onInvalid = (errors: FieldErrors<SearchValues>) => {
    const first =
      errors.from?.message ||
      errors.to?.message ||
      errors.date?.message ||
      errors.returnDate?.message ||
      errors.tripType?.message ||
      errors.pax?.message;
    toast.error(
      typeof first === "string" ? first : "Check your search details",
    );
  };

  const toIsoDay = (day: Date) => {
    const y = day.getFullYear();
    const m = String(day.getMonth() + 1).padStart(2, "0");
    const d = String(day.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const parseIsoDay = (iso: string) => new Date(`${iso}T12:00:00`);

  const onValid = (values: SearchValues) => {
    const fromCity = cities.find((c) => c.id === values.from);
    const toCity = cities.find((c) => c.id === values.to);
    // URLs / recent searches keep readable slugs; form values stay town UUIDs.
    const fromSlug = cityIdForUrl(cities, values.from) || values.from;
    const toSlug = cityIdForUrl(cities, values.to) || values.to;
    if (fromCity && toCity) {
      addRecentSearch({
        from: fromSlug,
        fromName: fromCity.name,
        to: toSlug,
        toName: toCity.name,
        date: values.date,
        pax: values.pax,
      });
    }

    const effectiveReturn =
      values.tripType === "round-trip" ? values.returnDate : undefined;

    if (onSearchSubmit) {
      startTransition(() => {
        onSearchSubmit({
          from: fromSlug,
          to: toSlug,
          date: values.date,
          returnDate: effectiveReturn,
          tripType: values.tripType,
          pax: values.pax,
        });
      });
      return;
    }

    const qs = new URLSearchParams({
      from: fromSlug,
      to: toSlug,
      date: values.date,
      pax: String(values.pax),
      tripType: values.tripType,
      ...(effectiveReturn ? { returnDate: effectiveReturn } : {}),
      ...(values.flexible ? { flex: "1" } : {}),
    });
    startTransition(() => {
      router.push(`/${locale}/search?${qs.toString()}`);
    });
  };

  const todayObj = new Date();
  todayObj.setHours(0, 0, 0, 0);
  const departObj = parseIsoDay(date);
  const returnFromDate = parseIsoDay(date);

  const paxContent = (
    <div className="flex items-center justify-between gap-4 p-3.5">
      <div>
        <div className="text-sm font-medium text-foreground">
          {t("passengers")}
        </div>
        <div className="text-xs text-muted-foreground">Max 6 per booking</div>
      </div>
      <div className="flex items-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() =>
            setValue("pax", Math.max(1, pax - 1), { shouldValidate: true })
          }
          disabled={pax <= 1}
          aria-label="Decrease passengers"
          className="h-9 w-9 border-border"
        >
          <Minus size={15} weight="bold" />
        </Button>
        <span className="tabular-nums w-5 text-center text-sm font-medium text-foreground">
          {pax}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() =>
            setValue("pax", Math.min(6, pax + 1), { shouldValidate: true })
          }
          disabled={pax >= 6}
          aria-label="Increase passengers"
          className="h-9 w-9 border-border"
        >
          <Plus size={15} weight="bold" />
        </Button>
      </div>
    </div>
  );

  const isCompact = variant === "compact";

  return (
    <Form {...form}>
      <form
        onSubmit={handleSubmit(onValid, onInvalid)}
        className={cn(
          "relative w-full bg-card text-card-foreground",
          fullBleed
            ? cn(
                "rounded-none",
                isCompact ? "py-2.5 shadow-xs" : "py-4 pb-4 shadow-lg"
              )
            : isCompact
              ? "rounded-md p-2.5 shadow-xs"
              : "rounded-xl border border-border/60 p-4 pb-4 shadow-[0_12px_40px_rgba(15,15,15,0.12)] md:px-6 md:pt-4"
        )}
        noValidate
      >
        <div
          className={cn(
            fullBleed &&
              "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8",
            fullBleed && !isCompact && "md:px-6"
          )}
        >
        {/* Google Flights-Style Top Utility Row: Trip Type, Passengers, Flexible Dates */}
        <div className="mb-3 flex min-h-9 items-center justify-between gap-x-2 gap-y-1">
          <div className="flex min-w-0 shrink-0 items-center gap-2">
            <FormField
              control={control}
              name="tripType"
              render={({ field }) => (
                <FormItem className="space-y-0">
                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-9 w-[9.5rem] shrink-0 justify-between gap-1.5 rounded-full border-transparent bg-muted px-3 text-xs font-medium text-foreground hover:bg-muted/80 active:scale-100"
                      >
                        <span className="truncate">
                          {t(TRIP_TYPE_LABEL_KEYS[field.value])}
                        </span>
                        <CaretDown
                          size={12}
                          weight="bold"
                          className="shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-[9.5rem]">
                      {TRIP_TYPES.map((type) => (
                        <DropdownMenuItem
                          key={type}
                          onSelect={() => {
                            if (!isTripType(type)) return;
                            field.onChange(type);
                            if (type === "round-trip") {
                              const currentDate = getValues("date");
                              const currentReturn = getValues("returnDate");
                              if (
                                !currentReturn ||
                                currentReturn < currentDate
                              ) {
                                setValue(
                                  "returnDate",
                                  addDaysISO(currentDate, 2),
                                );
                              }
                            }
                          }}
                          className={cn(
                            "text-xs font-medium",
                            field.value === type &&
                              "bg-primary-50 text-primary-700 focus:bg-primary-50 focus:text-primary-700 dark:bg-primary-950/60 dark:text-primary-300",
                          )}
                        >
                          {t(TRIP_TYPE_LABEL_KEYS[type])}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </FormItem>
              )}
            />

            {isDesktop ? (
              <DropdownMenu
                modal={false}
                open={paxOpen}
                onOpenChange={setPaxOpen}
              >
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="h-9 w-[8.75rem] shrink-0 justify-start gap-1.5 rounded-full border-transparent bg-muted px-3 text-xs font-medium text-foreground hover:bg-muted/80 active:scale-100"
                  >
                    <Users
                      size={15}
                      weight="regular"
                      className="text-muted-foreground"
                    />
                    <span className="tabular-nums">
                      {pax === 1
                        ? t("passengerSingular")
                        : t("passengerPlural", { count: pax })}
                    </span>
                    <CaretDown
                      size={12}
                      weight="bold"
                      className="text-muted-foreground"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-72 p-0">
                  <DropdownMenuLabel className="sr-only">
                    {t("passengers")}
                  </DropdownMenuLabel>
                  {paxContent}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-9 w-[8.75rem] shrink-0 justify-start gap-1.5 rounded-full border-transparent bg-muted px-3 text-xs font-medium text-foreground hover:bg-muted/80 active:scale-100"
                  onClick={() => setPaxOpen(true)}
                >
                  <Users
                    size={15}
                    weight="regular"
                    className="text-muted-foreground"
                  />
                  <span className="tabular-nums">
                    {pax === 1
                      ? t("passengerSingular")
                      : t("passengerPlural", { count: pax })}
                  </span>
                  <CaretDown
                    size={12}
                    weight="bold"
                    className="text-muted-foreground"
                  />
                </Button>
                <Drawer.Root open={paxOpen} onOpenChange={setPaxOpen}>
                  <Drawer.Portal>
                    <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
                    <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 rounded-t-xl bg-popover p-4 shadow-2xl">
                      <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-primary-200 dark:bg-primary-900" />
                      <Drawer.Title className="mb-2 font-heading text-sm font-medium text-foreground">
                        {t("passengers")}
                      </Drawer.Title>
                      {paxContent}
                    </Drawer.Content>
                  </Drawer.Portal>
                </Drawer.Root>
              </>
            )}
          </div>

          {!isCompact && (
            <FormField
              control={control}
              name="flexible"
              render={({ field }) => (
                <FormItem className="shrink-0 space-y-0">
                  <Label className="inline-flex h-9 cursor-pointer items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(checked) =>
                          field.onChange(checked === true)
                        }
                      />
                    </FormControl>
                    <span className="whitespace-nowrap">
                      {t("flexibleDates")}
                    </span>
                  </Label>
                </FormItem>
              )}
            />
          )}
        </div>

        {/* Main Input Row: [From ⇄ To] + [Departure | Return] (+ compact CTA) */}
        <div
          className={cn(
            "grid grid-cols-1 gap-2.5",
            isCompact
              ? "lg:grid-cols-[1.2fr_1fr_auto] lg:items-end"
              : "lg:grid-cols-[1.15fr_1fr] lg:items-end",
          )}
        >
          <div className="relative grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2">
            <FormField
              control={control}
              name="from"
              render={({ field }) => (
                <FormItem className="space-y-0">
                  <CityCombobox
                    label={t("from")}
                    placeholder={t("fromPlaceholder")}
                    cities={cities}
                    value={field.value}
                    excludeCityId={to}
                    open={fromOpen}
                    onOpenChange={(next) => {
                      setFromOpen(next);
                      if (next) {
                        setToOpen(false);
                        setDateOpen(false);
                        setReturnPickerOpen(false);
                      }
                    }}
                    onChange={(cityId) => {
                      field.onChange(cityId);
                      setFromOpen(false);
                      openNextField(() => {
                        setToOpen(true);
                        setDateOpen(false);
                        setReturnPickerOpen(false);
                      });
                    }}
                    compact={isCompact}
                  />
                </FormItem>
              )}
            />

            <motion.button
              type="button"
              onClick={handleSwap}
              aria-label={t("swap")}
              animate={
                prefersReducedMotion ? undefined : { rotate: swapCount * 180 }
              }
              transition={{ duration: 0.2 }}
              className="absolute left-1/2 top-1/2 z-10 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:bg-muted"
            >
              <ArrowsLeftRight size={14} weight="bold" aria-hidden="true" />
            </motion.button>

            <FormField
              control={control}
              name="to"
              render={({ field }) => (
                <FormItem className="space-y-0">
                  <CityCombobox
                    label={t("to")}
                    placeholder={t("toPlaceholder")}
                    cities={cities}
                    value={field.value}
                    excludeCityId={from}
                    open={toOpen}
                    onOpenChange={(next) => {
                      setToOpen(next);
                      if (next) {
                        setFromOpen(false);
                        setDateOpen(false);
                        setReturnPickerOpen(false);
                      }
                    }}
                    onChange={(cityId) => {
                      field.onChange(cityId);
                      setToOpen(false);
                      openNextField(() => {
                        setDateOpen(true);
                        setFromOpen(false);
                        setReturnPickerOpen(false);
                      });
                    }}
                    compact={isCompact}
                  />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <FormField
              control={control}
              name="date"
              render={({ field }) => (
                <FormItem className="space-y-0">
                  <DatePicker
                    label={t("date")}
                    value={departObj}
                    fromDate={todayObj}
                    markedLabel={t("busesAvailable")}
                    {...departCalendar}
                    compact={isCompact}
                    open={dateOpen}
                    onOpenChange={(next) => {
                      setDateOpen(next);
                      if (next) {
                        setFromOpen(false);
                        setToOpen(false);
                        setReturnPickerOpen(false);
                      }
                    }}
                    formatValue={(d) => formatDate(toIsoDay(d), locale)}
                    onChange={(day) => {
                      if (!day) return;
                      const iso = toIsoDay(day);
                      field.onChange(iso);
                      const currentReturn = getValues("returnDate");
                      if (!currentReturn || currentReturn < iso) {
                        setValue("returnDate", addDaysISO(iso, 2));
                      }
                      setDateOpen(false);
                      if (getValues("tripType") === "round-trip") {
                        openNextField(() => {
                          setReturnPickerOpen(true);
                          setFromOpen(false);
                          setToOpen(false);
                        });
                      }
                    }}
                  />
                </FormItem>
              )}
            />

            <div
              className={cn("min-w-0", isCompact ? "h-11" : "h-[52px] md:h-12")}
            >
              {tripType === "round-trip" ? (
                <FormField
                  control={control}
                  name="returnDate"
                  render={({ field }) => (
                    <FormItem className="h-full space-y-0">
                      <DatePicker
                        label={t("returnDate")}
                        value={parseIsoDay(field.value || returnDate)}
                        fromDate={returnFromDate}
                        markedLabel={t("busesAvailable")}
                        {...returnCalendar}
                        compact={isCompact}
                        align="end"
                        open={returnPickerOpen}
                        onOpenChange={(next) => {
                          setReturnPickerOpen(next);
                          if (next) {
                            setFromOpen(false);
                            setToOpen(false);
                            setDateOpen(false);
                          }
                        }}
                        formatValue={(d) => formatDate(toIsoDay(d), locale)}
                        onChange={(day) => {
                          if (!day) return;
                          field.onChange(toIsoDay(day));
                        }}
                      />
                    </FormItem>
                  )}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setValue("tripType", "round-trip");
                    if (returnDate < date) {
                      setValue("returnDate", addDaysISO(date, 2));
                    }
                    setReturnPickerOpen(true);
                  }}
                  className="flex h-full w-full items-center gap-2.5 rounded-md border border-dashed border-border bg-background/60 px-3 py-2 text-left transition-colors hover:bg-muted/50"
                >
                  <CalendarBlank
                    size={18}
                    weight="regular"
                    className="shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-300">
                      {t("returnDate")}
                    </div>
                    <div className="truncate font-date text-[13px] font-normal leading-tight text-foreground">
                      + Add return
                    </div>
                  </div>
                </button>
              )}
            </div>
          </div>

          {isCompact && (
            <Button
              type="submit"
              loading={isPending}
              className="min-h-[44px] w-full rounded-lg lg:w-auto"
            >
              {!isPending && (
                <MagnifyingGlass size={16} weight="bold" aria-hidden="true" />
              )}
              <span>{t("searchCta")}</span>
            </Button>
          )}
        </div>

        {!isCompact && (
          <div className="mt-3 flex h-7 items-center gap-1.5 overflow-hidden">
            {storeHydrated && recentSearches.length > 0 ? (
              <>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  <ClockCounterClockwise size={13} />
                  {t("recentSearches")}:
                </span>
                <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto">
                  {recentSearches.map((s) => (
                    <button
                      key={`${s.from}-${s.to}`}
                      type="button"
                      onClick={() =>
                        router.push(
                          `/${locale}/search?from=${s.from}&to=${s.to}&date=${s.date}&pax=${s.pax}`,
                        )
                      }
                      className="shrink-0 rounded-md border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      {s.fromName} → {s.toName}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        )}

        {!isCompact && (
          <div className="mt-4 -mb-8 flex justify-center md:-mb-9">
            <Button
              type="submit"
              loading={isPending}
              className="min-h-[44px] rounded-full px-7 shadow-md"
            >
              {!isPending && (
                <MagnifyingGlass size={17} weight="bold" aria-hidden="true" />
              )}
              <span>{t("searchCta")}</span>
            </Button>
          </div>
        )}
        </div>
      </form>
    </Form>
  );
}
