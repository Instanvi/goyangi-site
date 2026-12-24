"use client";

import {
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  useFieldArray,
  useForm,
  type FieldErrors,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft } from "@phosphor-icons/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getTripById } from "@/features/trips/api/trips.service";
import { getTripSeats } from "@/features/seats/api/seats.service";
import { useBookingStore } from "@/store/booking";
import { useAuthStore } from "@/store/auth";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { BookingTripSummary } from "@/features/bookings/components/booking-trip-summary";
import {
  computeBookingFare,
  resolveQuotedFare,
} from "@/features/bookings/lib/fare";
import {
  prefetchSeatQuote,
  useSeatQuote,
} from "@/features/pricing/hooks/use-pricing";
import type { TripTicketCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CheckoutPhoneField } from "@/components/checkout/CheckoutPhoneField";
import { HoldTimer } from "@/components/checkout/HoldTimer";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import {
  cn,
  formatXAF,
  hasDeparted,
  isValidPhone,
  normalizePhone,
  realEmail,
  routeStopId,
} from "@/lib/utils";

/** Messages are keys of the `checkout` translations. */
const passengerEntrySchema = z.object({
  seatNumber: z.string().min(1),
  firstName: z.string().trim().min(2, "errorFirstName"),
  lastName: z.string().trim().min(2, "errorLastName"),
  phone: z.string().refine(isValidPhone, "errorPhone"),
  gender: z.enum(["", "male", "female", "other"]).optional(),
  idDocType: z.enum(["", "national_id", "passport", "driver_license"]).optional(),
  idDocNumber: z.string().optional(),
  luggageCount: z.number().int().min(0).max(5),
  ticketCategoryId: z.string().optional(),
});

const passengersSchema = z.object({
  contactFirstName: z.string().trim().min(2, "errorFirstName"),
  contactLastName: z.string().trim().min(2, "errorLastName"),
  contactPhone: z.string().refine(isValidPhone, "errorPhone"),
  contactEmail: z.string().email("errorEmail").optional().or(z.literal("")),
  passengers: z.array(passengerEntrySchema).min(1),
  notes: z.string().max(300).optional(),
});

type PassengersFormValues = z.infer<typeof passengersSchema>;

type PassengersFieldPath =
  | "contactFirstName"
  | "contactLastName"
  | "contactPhone"
  | "contactEmail"
  | `passengers.${number}.firstName`
  | `passengers.${number}.lastName`
  | `passengers.${number}.phone`;

function firstPassengersError(
  formErrors: FieldErrors<PassengersFormValues>,
  usingContactForFirstPassenger: boolean
): PassengersFieldPath | null {
  for (const key of [
    "contactFirstName",
    "contactLastName",
    "contactPhone",
    "contactEmail",
  ] as const) {
    if (formErrors[key]?.message) return key;
  }

  const passengers = formErrors.passengers;
  if (!Array.isArray(passengers)) return null;

  for (let index = 0; index < passengers.length; index += 1) {
    const passenger = passengers[index];
    if (!passenger) continue;
    const hidden = index === 0 && usingContactForFirstPassenger;
    if (passenger.firstName?.message) {
      return hidden ? "contactFirstName" : `passengers.${index}.firstName`;
    }
    if (passenger.lastName?.message) {
      return hidden ? "contactLastName" : `passengers.${index}.lastName`;
    }
    if (passenger.phone?.message) {
      return hidden ? "contactPhone" : `passengers.${index}.phone`;
    }
  }

  return null;
}

export default function PassengersPage({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const { tripId } = use(params);
  const t = useTranslations("checkout");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isCheckoutPending, startCheckoutTransition] = useTransition();

  const authUser = useAuthStore((s) => s.user);
  const {
    selectedTrip,
    selectedSeats,
    passengerCount,
    boardingStopId,
    alightingStopId,
    segmentPriceMinor,
    holdExpiresAt,
    customer,
    passengersDraft,
    sameAsContact: storedSameAsContact,
    bookingNotes,
    restoreSelectedTrip,
    setCustomer,
    setPassengersDraft,
    startHoldTimer,
  } = useBookingStore();

  const seatsToUse = selectedSeats;
  const hydrated = useBookingStoreHydrated();
  const [holdExpired, setHoldExpired] = useState(false);
  const holdStartedRef = useRef(false);
  const tripFetchRef = useRef<string | null>(null);
  const [sameAsContact, setSameAsContact] = useState(storedSameAsContact);
  /** Open accordion panel for the passenger currently being edited. */
  const [openPaxPanel, setOpenPaxPanel] = useState<string | undefined>();

  const { data: seatMapData } = useQuery({
    queryKey: ["trip-seats-checkout", tripId],
    queryFn: () => getTripSeats(tripId),
    enabled: Boolean(tripId),
    staleTime: 60_000,
  });

  const ticketCategories: TripTicketCategory[] = useMemo(() => {
    const rows = seatMapData?.ticketCategories ?? [];
    return [...rows].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.priceMinor - b.priceMinor
    );
  }, [seatMapData?.ticketCategories]);

  const defaultTicketCategoryId = ticketCategories[0]?.id ?? "";

  useEffect(() => {
    if (!hydrated) return;
    if (selectedTrip?.id === tripId) return;
    if (tripFetchRef.current === tripId) return;
    tripFetchRef.current = tripId;
    void getTripById(tripId).then((trip) => {
      if (trip) restoreSelectedTrip(trip);
    });
  }, [hydrated, selectedTrip?.id, tripId, restoreSelectedTrip]);

  useEffect(() => {
    if (!hydrated || holdStartedRef.current) return;
    holdStartedRef.current = true;
    if (!holdExpiresAt) startHoldTimer();
  }, [hydrated, holdExpiresAt, startHoldTimer]);

  const markHoldExpired = useCallback(() => {
    setHoldExpired(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (selectedSeats.length > 0) return;
    toast.error(t("selectSeatsFirst"));
    router.replace(
      `/${locale}/booking/${tripId}/seats?pax=${Math.max(1, passengerCount)}`
    );
  }, [hydrated, selectedSeats.length, passengerCount, tripId, locale, router, t]);

  const authNameParts = (authUser?.name ?? "").trim().split(" ");
  const defaultFirst = customer?.firstName || authNameParts[0] || "";
  const defaultLast =
    customer?.lastName || authNameParts.slice(1).join(" ") || "";
  const defaultPhone = customer?.phone || authUser?.phoneNumber || "";
  const defaultEmail = realEmail(customer?.email) || realEmail(authUser?.email);

  const draftBySeat = useMemo(() => {
    const map = new Map(passengersDraft.map((p) => [p.seatNumber, p]));
    return map;
  }, [passengersDraft]);

  const form = useForm<PassengersFormValues>({
    resolver: zodResolver(passengersSchema),
    defaultValues: {
      contactFirstName: defaultFirst,
      contactLastName: defaultLast,
      contactPhone: defaultPhone,
      contactEmail: defaultEmail,
      notes: bookingNotes || "",
      passengers: seatsToUse.map((seat, idx) => {
        const draft = draftBySeat.get(seat);
        return {
          seatNumber: seat,
          firstName: draft?.firstName ?? (idx === 0 ? defaultFirst : ""),
          lastName: draft?.lastName ?? (idx === 0 ? defaultLast : ""),
          phone: draft?.phone ?? (idx === 0 ? defaultPhone : ""),
          gender: (draft?.gender as "" | "male" | "female" | "other" | undefined) ?? "",
          idDocType:
            (draft?.idDocType as
              | ""
              | "national_id"
              | "passport"
              | "driver_license"
              | undefined) ?? "",
          idDocNumber: draft?.idDocNumber ?? "",
          luggageCount: draft?.luggageCount ?? 0,
          ticketCategoryId: draft?.ticketCategoryId ?? "",
        };
      }),
    },
  });

  const { control, handleSubmit, getValues, setValue, setFocus, watch } = form;
  const { fields, replace } = useFieldArray({
    control,
    name: "passengers",
  });

  const seatsKey = seatsToUse.join(",");
  useEffect(() => {
    const current = getValues("passengers");
    const contact = getValues();
    if (
      current.length !== seatsToUse.length ||
      current.some((p, i) => p.seatNumber !== seatsToUse[i])
    ) {
      replace(
        seatsToUse.map((seat, idx) => {
          const draft = draftBySeat.get(seat);
          return {
            seatNumber: seat,
            firstName:
              draft?.firstName ??
              current[idx]?.firstName ??
              (idx === 0 ? contact.contactFirstName : ""),
            lastName:
              draft?.lastName ??
              current[idx]?.lastName ??
              (idx === 0 ? contact.contactLastName : ""),
            phone:
              draft?.phone ??
              current[idx]?.phone ??
              (idx === 0 ? contact.contactPhone : ""),
            gender: (draft?.gender as "" | "male" | "female" | "other" | undefined) ??
              current[idx]?.gender ??
              "",
            idDocType:
              (draft?.idDocType as
                | ""
                | "national_id"
                | "passport"
                | "driver_license"
                | undefined) ??
              current[idx]?.idDocType ??
              "",
            idDocNumber: draft?.idDocNumber ?? current[idx]?.idDocNumber ?? "",
            luggageCount:
              draft?.luggageCount ?? current[idx]?.luggageCount ?? 0,
            ticketCategoryId:
              draft?.ticketCategoryId ??
              current[idx]?.ticketCategoryId ??
              defaultTicketCategoryId,
          };
        })
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seatsKey]);

  const copyContactOntoFirstPassenger = () => {
    const contact = getValues();
    setValue("passengers.0.firstName", contact.contactFirstName, {
      shouldValidate: false,
    });
    setValue("passengers.0.lastName", contact.contactLastName, {
      shouldValidate: false,
    });
    setValue("passengers.0.phone", contact.contactPhone, {
      shouldValidate: false,
    });
  };

  // Prefill contact from auth when empty
  useEffect(() => {
    if (!hydrated) return;
    if (!getValues("contactFirstName") && defaultFirst) {
      setValue("contactFirstName", defaultFirst);
    }
    if (!getValues("contactLastName") && defaultLast) {
      setValue("contactLastName", defaultLast);
    }
    if (!getValues("contactPhone") && defaultPhone) {
      setValue("contactPhone", defaultPhone);
    }
    if (!getValues("contactEmail") && defaultEmail) {
      setValue("contactEmail", defaultEmail);
    }
  }, [
    hydrated,
    defaultFirst,
    defaultLast,
    defaultPhone,
    defaultEmail,
    getValues,
    setValue,
  ]);

  const watchedPassengers = watch("passengers");

  useEffect(() => {
    if (!defaultTicketCategoryId) return;
    const current = getValues("passengers");
    for (let i = 0; i < current.length; i += 1) {
      if (!current[i]?.ticketCategoryId) {
        setValue(`passengers.${i}.ticketCategoryId`, defaultTicketCategoryId);
      }
    }
  }, [defaultTicketCategoryId, getValues, setValue, seatsToUse.length]);

  // Trip fares cover the whole route: ask core what each type costs on this ride.
  const categoryQuoteInput = useMemo(() => {
    if (!tripId || ticketCategories.length === 0) return null;
    return {
      tripId,
      channel: "online" as const,
      seats: ticketCategories.map((category) => ({
        ticketCategoryId: category.id,
        boardingStopId: routeStopId(boardingStopId) || undefined,
        alightingStopId: routeStopId(alightingStopId) || undefined,
      })),
    };
  }, [tripId, ticketCategories, boardingStopId, alightingStopId]);
  const { data: categoryQuote } = useSeatQuote(categoryQuoteInput);
  const ridePrices = useMemo(
    () =>
      new Map(
        (categoryQuote?.seats ?? []).map((line) => [
          line.ticketCategoryId,
          line.segmentFareMinor ?? line.baseFareMinor,
        ])
      ),
    [categoryQuote]
  );
  const categoryLabel = (category: TripTicketCategory) => {
    const price = ridePrices.get(category.id);
    return price === undefined
      ? category.name
      : `${category.name} · ${formatXAF(price, locale)}`;
  };

  const unitPriceMinor = segmentPriceMinor ?? selectedTrip?.priceMinor ?? 5000;
  const fallbackFare = computeBookingFare({
    passengers: watchedPassengers ?? [],
    ticketCategories: ticketCategories.flatMap((category) => {
      const priceMinor = ridePrices.get(category.id);
      return priceMinor === undefined ? [] : [{ ...category, priceMinor }];
    }),
    unitPriceMinor,
    seatCount: seatsToUse.length,
  });

  const quoteSeatsInput = useMemo(() => {
    if (!tripId || seatsToUse.length === 0) return null;
    const board = routeStopId(boardingStopId);
    const alight = routeStopId(alightingStopId);
    return {
      tripId,
      channel: "online" as const,
      seats: seatsToUse.map((seatNumber, i) => ({
        seatNumber,
        ticketCategoryId: watchedPassengers?.[i]?.ticketCategoryId || undefined,
        boardingStopId: board || undefined,
        alightingStopId: alight || undefined,
      })),
    };
  }, [
    tripId,
    seatsToUse,
    watchedPassengers,
    boardingStopId,
    alightingStopId,
  ]);

  const quoteQuery = useSeatQuote(quoteSeatsInput);
  const {
    subtotalMinor,
    serviceFeeMinor,
    bookingFeeMinor,
    amountDueToBookMinor,
    appliedRules,
  } = resolveQuotedFare({
    quote: quoteQuery.data,
    fallback: fallbackFare,
  });
  const summaryTotalMinor = Math.max(0, amountDueToBookMinor);
  const showTicketCategoryPicker = ticketCategories.length > 1;
  const tripDeparted = Boolean(
    selectedTrip && hasDeparted(selectedTrip.departureAt)
  );

  const onSubmit = (data: PassengersFormValues) => {
    if (!selectedTrip || holdExpired || tripDeparted) {
      if (tripDeparted) toast.error(t("tripDeparted"));
      return;
    }

    if (sameAsContact && data.passengers.length > 0) {
      data.passengers[0] = {
        ...data.passengers[0],
        firstName: data.contactFirstName,
        lastName: data.contactLastName,
        phone: data.contactPhone,
      };
    }

    setCustomer({
      firstName: data.contactFirstName.trim(),
      lastName: data.contactLastName.trim(),
      phone: normalizePhone(data.contactPhone),
      email: data.contactEmail?.trim() || undefined,
      nationality: "CM",
      preferredLanguage: (locale === "fr" ? "fr" : "en") as "en" | "fr",
    });
    setPassengersDraft(
      data.passengers.map((p) => ({
        seatNumber: p.seatNumber,
        firstName: p.firstName.trim(),
        lastName: p.lastName.trim(),
        phone: normalizePhone(p.phone),
        gender: p.gender || undefined,
        idDocType: p.idDocType || undefined,
        idDocNumber: p.idDocNumber?.trim() || undefined,
        luggageCount: Number.isFinite(p.luggageCount) ? p.luggageCount : 0,
        ticketCategoryId: p.ticketCategoryId || undefined,
      })),
      { sameAsContact, notes: data.notes?.trim() || "" }
    );

    if (quoteSeatsInput) {
      void prefetchSeatQuote(queryClient, quoteSeatsInput);
    }
    startCheckoutTransition(() => {
      router.push(`/${locale}/booking/${tripId}/checkout`);
    });
  };

  const editablePaxIndices = useMemo(
    () =>
      fields
        .map((_, index) => index)
        .filter((index) => !(index === 0 && sameAsContact)),
    [fields, sameAsContact]
  );

  useEffect(() => {
    if (openPaxPanel !== undefined) return;
    const first = editablePaxIndices[0];
    if (first !== undefined) setOpenPaxPanel(`pax-${first}`);
  }, [editablePaxIndices, openPaxPanel]);

  const onInvalid = (formErrors: FieldErrors<PassengersFormValues>) => {
    const field = firstPassengersError(formErrors, sameAsContact);
    if (!field) {
      toast.error(t("errorForm"));
      return;
    }
    const match = /^passengers\.(\d+)\./.exec(field);
    if (match) {
      setOpenPaxPanel(`pax-${match[1]}`);
    }
    requestAnimationFrame(() => setFocus(field));
  };

  const submitPassengers = handleSubmit(onSubmit, onInvalid);

  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (sameAsContact && getValues("passengers").length > 0) {
      copyContactOntoFirstPassenger();
    }
    // Copy lead phone into contact if contact phone empty
    const contactPhone = getValues("contactPhone");
    const leadPhone = getValues("passengers.0.phone");
    if (!contactPhone?.trim() && leadPhone?.trim()) {
      setValue("contactPhone", leadPhone);
    }
    void submitPassengers(event);
  };

  if (hydrated && seatsToUse.length === 0) {
    return (
      <main className="mx-auto flex min-h-[40vh] w-full max-w-xl flex-col items-center justify-center gap-3 px-4 py-16 text-center">
        <p className="text-sm text-muted-foreground">
          {t("noSeats")}
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href={`/${locale}/booking/${tripId}/seats?pax=${passengerCount}`}>
            {t("chooseSeats")}
          </Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:pb-20 lg:px-8">
      <div className="mb-4">
        <Link
          href={`/${locale}/booking/${tripId}/seats?pax=${Math.max(1, passengerCount)}`}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} weight="bold" />
          {t("backToSeats")}
        </Link>
      </div>

      <BookingStepper
        currentStep={3}
        tripId={tripId}
        canReachSeats
        canReachPassengers={seatsToUse.length > 0}
      />

      <div className="mb-4 mt-2">
        <h1 className="font-heading text-lg font-medium text-foreground sm:text-xl">
          {t("yourDetails")}
        </h1>
      </div>

      {fields.length > 1 ? (
        <div className="mb-6 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setSameAsContact(true);
              copyContactOntoFirstPassenger();
            }}
            className={cn(
              "rounded-md border px-3 py-3 text-left text-sm transition-colors",
              sameAsContact
                ? "border-primary-600 bg-primary-50/70 font-medium text-foreground dark:bg-primary-950/40"
                : "border-border text-muted-foreground hover:border-primary-300 hover:text-foreground"
            )}
          >
            {t("forMyself")}
            <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
              {t("forMyselfHint")}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSameAsContact(false)}
            className={cn(
              "rounded-md border px-3 py-3 text-left text-sm transition-colors",
              !sameAsContact
                ? "border-primary-600 bg-primary-50/70 font-medium text-foreground dark:bg-primary-950/40"
                : "border-border text-muted-foreground hover:border-primary-300 hover:text-foreground"
            )}
          >
            {t("forOthers")}
            <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
              {t("forOthersHint")}
            </span>
          </button>
        </div>
      ) : null}

      {tripDeparted && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
        >
          <span>{t("tripDeparted")}</span>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => router.push(`/${locale}/search`)}
          >
            {t("findAnotherTrip")}
          </Button>
        </div>
      )}

      <HoldTimer
        holdExpiresAt={holdExpiresAt}
        onExpired={markHoldExpired}
        onReselect={() =>
          router.push(
            `/${locale}/booking/${tripId}/seats?pax=${Math.max(1, passengerCount)}`
          )
        }
      />

      <Form {...form}>
        <form
          onSubmit={onFormSubmit}
          className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12"
          noValidate
        >
          <div className="space-y-8">
            <section className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={control}
                  name="contactFirstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required className="font-medium">
                        {t("firstName")}
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="text"
                          autoComplete="given-name"
                          className="h-12 rounded-md text-base"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="contactLastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required className="font-medium">
                        {t("lastName")}
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="text"
                          autoComplete="family-name"
                          className="h-12 rounded-md text-base"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="contactPhone"
                  render={({ field, fieldState }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel required className="font-medium">
                        {t("phone")}
                      </FormLabel>
                      <FormControl>
                        <CheckoutPhoneField
                          id="contactPhone"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          error={Boolean(fieldState.error)}
                          className="h-12"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="contactEmail"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel className="font-medium">
                        {t("email")}
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          className="h-12 rounded-md text-base"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </section>

            {fields.length > 1 || showTicketCategoryPicker ? (
              <section className="space-y-5 border-t border-border pt-6">
                {sameAsContact && showTicketCategoryPicker ? (
                  <div className="space-y-3">
                    <h2 className="text-sm font-medium text-foreground">
                      {t("seatYou", { seat: fields[0]?.seatNumber ?? "" })}
                    </h2>
                    <FormField
                      control={control}
                      name="passengers.0.ticketCategoryId"
                      render={({ field: catField }) => (
                        <FormItem>
                          <FormLabel>{t("ticketType")}</FormLabel>
                          <Select
                            value={catField.value || defaultTicketCategoryId}
                            onValueChange={catField.onChange}
                          >
                            <FormControl>
                              <SelectTrigger className="h-11 rounded-md text-sm">
                                <SelectValue placeholder={t("selectPlaceholder")} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {ticketCategories.map((cat) => (
                                <SelectItem key={cat.id} value={cat.id}>
                                  {categoryLabel(cat)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ) : null}

                {editablePaxIndices.length > 0 ? (
                  <div className="space-y-4">
                    <h2 className="text-sm font-medium text-foreground">
                      {sameAsContact
                        ? t("otherPassengers")
                        : t("passengersHeading")}
                    </h2>

                    <Accordion
                      type="single"
                      collapsible
                      value={openPaxPanel}
                      onValueChange={setOpenPaxPanel}
                      className="divide-y divide-border border-y border-border"
                    >
                      {fields.map((field, index) => {
                        if (index === 0 && sameAsContact) return null;

                        const p = watchedPassengers?.[index];
                        const filled = Boolean(
                          p &&
                            p.firstName.trim().length >= 2 &&
                            p.lastName.trim().length >= 2 &&
                            isValidPhone(p.phone)
                        );
                        const summaryName = [p?.firstName, p?.lastName]
                          .map((part) => part?.trim())
                          .filter(Boolean)
                          .join(" ");

                        return (
                          <AccordionItem
                            key={field.id}
                            value={`pax-${index}`}
                            className="border-0"
                          >
                            <AccordionTrigger className="px-0 hover:bg-transparent sm:px-0">
                              <span className="flex min-w-0 flex-1 items-center gap-2 text-left">
                                <span className="truncate font-medium text-foreground">
                                  {t("seatPassenger", {
                                    seat: field.seatNumber,
                                    number: index + 1,
                                  })}
                                </span>
                                {filled ? (
                                  <span className="truncate text-xs font-normal text-muted-foreground">
                                    {summaryName}
                                  </span>
                                ) : (
                                  <span className="text-xs font-normal text-muted-foreground">
                                    {t("addDetails")}
                                  </span>
                                )}
                              </span>
                            </AccordionTrigger>
                            <AccordionContent className="px-0 text-foreground sm:px-0">
                              <div className="space-y-3 pb-2">
                                {showTicketCategoryPicker ? (
                                  <FormField
                                    control={control}
                                    name={`passengers.${index}.ticketCategoryId`}
                                    render={({ field: catField }) => (
                                      <FormItem>
                                        <FormLabel>{t("ticketType")}</FormLabel>
                                        <Select
                                          value={
                                            catField.value ||
                                            defaultTicketCategoryId
                                          }
                                          onValueChange={catField.onChange}
                                        >
                                          <FormControl>
                                            <SelectTrigger className="h-11 rounded-md text-sm">
                                              <SelectValue placeholder={t("selectPlaceholder")} />
                                            </SelectTrigger>
                                          </FormControl>
                                          <SelectContent>
                                            {ticketCategories.map((cat) => (
                                              <SelectItem
                                                key={cat.id}
                                                value={cat.id}
                                              >
                                                {categoryLabel(cat)}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                ) : null}

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                  <FormField
                                    control={control}
                                    name={`passengers.${index}.firstName`}
                                    render={({ field: paxField }) => (
                                      <FormItem>
                                        <FormLabel
                                          required
                                          className="font-medium"
                                        >
                                          {t("firstName")}
                                        </FormLabel>
                                        <FormControl>
                                          <Input
                                            type="text"
                                            className="h-12 rounded-md text-base"
                                            {...paxField}
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <FormField
                                    control={control}
                                    name={`passengers.${index}.lastName`}
                                    render={({ field: paxField }) => (
                                      <FormItem>
                                        <FormLabel
                                          required
                                          className="font-medium"
                                        >
                                          {t("lastName")}
                                        </FormLabel>
                                        <FormControl>
                                          <Input
                                            type="text"
                                            className="h-12 rounded-md text-base"
                                            {...paxField}
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <FormField
                                    control={control}
                                    name={`passengers.${index}.phone`}
                                    render={({
                                      field: paxField,
                                      fieldState,
                                    }) => (
                                      <FormItem className="sm:col-span-2">
                                        <FormLabel
                                          required
                                          className="font-medium"
                                        >
                                          {t("phone")}
                                        </FormLabel>
                                        <FormControl>
                                          <CheckoutPhoneField
                                            id={`pax-phone-${index}`}
                                            value={paxField.value}
                                            onChange={paxField.onChange}
                                            onBlur={paxField.onBlur}
                                            error={Boolean(fieldState.error)}
                                            className="h-12"
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                </div>
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        );
                      })}
                    </Accordion>
                  </div>
                ) : null}
              </section>
            ) : null}

          </div>

          <aside>
            {selectedTrip ? (
              <BookingTripSummary
                trip={selectedTrip}
                seats={seatsToUse}
                subtotalMinor={subtotalMinor}
                serviceFeeMinor={serviceFeeMinor}
                bookingFeeMinor={bookingFeeMinor}
                totalMinor={summaryTotalMinor}
                appliedRules={appliedRules}
                cta={
                  <Button
                    type="submit"
                    size="lg"
                    fullWidth
                    loading={isCheckoutPending}
                    aria-busy={isCheckoutPending}
                    disabled={holdExpired || tripDeparted}
                    className="h-12 rounded-md bg-primary-500 text-base font-medium text-white hover:bg-primary-600"
                  >
                    {t("continueToPayment")}
                  </Button>
                }
              />
            ) : null}
          </aside>

          <div className="pb-safe fixed inset-x-0 bottom-[64px] z-30 border-t border-border bg-background/95 px-4 pt-3 backdrop-blur-md md:bottom-0 lg:hidden">
            <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  {t("seatCount", { count: seatsToUse.length })}
                </div>
                <div className="tabular-nums font-heading text-lg font-medium text-foreground">
                  {formatXAF(summaryTotalMinor, locale)}
                </div>
              </div>
              <Button
                type="submit"
                size="lg"
                loading={isCheckoutPending}
                aria-busy={isCheckoutPending}
                disabled={holdExpired || tripDeparted}
                className="h-12 rounded-md bg-primary-500 px-6 text-sm font-medium text-white hover:bg-primary-600"
              >
                {t("continueShort")}
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </main>
  );
}
