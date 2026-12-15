"use client";

import {
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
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
import {
  ArrowLeft,
  CaretDown,
  CheckCircle,
  User,
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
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
import { useSeatQuote } from "@/features/pricing/hooks/use-pricing";
import type { TripTicketCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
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
  GENDER_OPTIONS,
  ID_DOC_OPTIONS,
  LUGGAGE_COUNT_OPTIONS,
} from "@/features/bookings/constants";
import { CheckoutPhoneField } from "@/components/checkout/CheckoutPhoneField";
import { HoldTimer } from "@/components/checkout/HoldTimer";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import {
  cn,
  formatXAF,
  hasDeparted,
  isValidPhone,
  normalizePhone,
  routeStopId,
} from "@/lib/utils";

const passengerEntrySchema = z.object({
  seatNumber: z.string().min(1),
  firstName: z.string().min(2, "First name is required"),
  lastName: z.string().min(2, "Last name is required"),
  phone: z.string().refine(isValidPhone, "Enter a valid phone number"),
  gender: z.enum(["", "male", "female", "other"]).optional(),
  idDocType: z.enum(["", "national_id", "passport", "driver_license"]).optional(),
  idDocNumber: z.string().optional(),
  luggageCount: z.number().int().min(0).max(5),
  ticketCategoryId: z.string().optional(),
});

const passengersSchema = z.object({
  contactFirstName: z.string().min(2, "First name is required"),
  contactLastName: z.string().min(2, "Last name is required"),
  contactPhone: z.string().refine(isValidPhone, "Enter a valid phone number"),
  contactEmail: z.string().email("Invalid email").optional().or(z.literal("")),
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
): { message: string; name: PassengersFieldPath } | null {
  for (const key of [
    "contactFirstName",
    "contactLastName",
    "contactPhone",
    "contactEmail",
  ] as const) {
    const message = formErrors[key]?.message;
    if (typeof message === "string" && message) {
      return { message, name: key };
    }
  }

  const passengers = formErrors.passengers;
  if (!Array.isArray(passengers)) return null;

  for (let index = 0; index < passengers.length; index += 1) {
    const passenger = passengers[index];
    if (!passenger) continue;
    const hidden = index === 0 && usingContactForFirstPassenger;
    const checks: {
      key: "firstName" | "lastName" | "phone";
      name: PassengersFieldPath;
    }[] = [
      {
        key: "firstName",
        name: hidden ? "contactFirstName" : `passengers.${index}.firstName`,
      },
      {
        key: "lastName",
        name: hidden ? "contactLastName" : `passengers.${index}.lastName`,
      },
      {
        key: "phone",
        name: hidden ? "contactPhone" : `passengers.${index}.phone`,
      },
    ];
    for (const check of checks) {
      const message = passenger[check.key]?.message;
      if (typeof message === "string" && message) {
        return {
          message: hidden ? message : `Passenger ${index + 1}: ${message}`,
          name: check.name,
        };
      }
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
  const [expandedOptional, setExpandedOptional] = useState<
    Record<number, boolean>
  >({});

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
    if (!holdExpiresAt) startHoldTimer(15);
  }, [hydrated, holdExpiresAt, startHoldTimer]);

  const markHoldExpired = useCallback(() => {
    setHoldExpired(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (selectedSeats.length > 0) return;
    toast.error("Select your seats before entering passenger details.");
    router.replace(
      `/${locale}/booking/${tripId}/seats?pax=${Math.max(1, passengerCount)}`
    );
  }, [hydrated, selectedSeats.length, passengerCount, tripId, locale, router]);

  const authNameParts = (authUser?.name ?? "").trim().split(" ");
  const defaultFirst = customer?.firstName || authNameParts[0] || "";
  const defaultLast =
    customer?.lastName || authNameParts.slice(1).join(" ") || "";
  const defaultPhone = customer?.phone || authUser?.phoneNumber || "";
  const defaultEmail = customer?.email || authUser?.email || "";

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

  const unitPriceMinor = segmentPriceMinor ?? selectedTrip?.priceMinor ?? 5000;
  const fallbackFare = computeBookingFare({
    passengers: watchedPassengers ?? [],
    ticketCategories,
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
  const { subtotalMinor, serviceFeeMinor, totalMinor, appliedRules } =
    resolveQuotedFare({
      quote: quoteQuery.data,
      fallback: fallbackFare,
    });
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

    const customerPayload = {
      firstName: data.contactFirstName.trim(),
      lastName: data.contactLastName.trim(),
      phone: normalizePhone(data.contactPhone),
      email: data.contactEmail?.trim() || undefined,
      nationality: "CM",
      preferredLanguage: (locale === "fr" ? "fr" : "en") as "en" | "fr",
    };
    setCustomer(customerPayload);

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

    router.push(`/${locale}/booking/${tripId}/checkout`);
  };

  const onInvalid = (formErrors: FieldErrors<PassengersFormValues>) => {
    const first = firstPassengersError(formErrors, sameAsContact);
    toast.error(first?.message ?? "Check the form and try again.");
    if (!first) return;
    setFocus(first.name);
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
          No seats selected. Returning to the seat map…
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href={`/${locale}/booking/${tripId}/seats?pax=${passengerCount}`}>
            Choose seats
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
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} weight="bold" />
          Back to seats
        </Link>
      </div>

      <BookingStepper
        currentStep={3}
        tripId={tripId}
        canReachSeats
        canReachPassengers={seatsToUse.length > 0}
      />

      <div className="mb-8 mt-2">
        <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          Passenger details
        </h1>
        <p className="mt-2 max-w-xl text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
          Tell us who is traveling. You&apos;ll choose payment on the next step.
        </p>
      </div>

      {tripDeparted && (
        <div
          role="alert"
          className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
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
          className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14"
          noValidate
        >
          <div className="space-y-10">
            <section className="space-y-5 border-b border-border pb-10">
              <div>
                <h2 className="font-heading text-2xl font-medium tracking-tight text-foreground">
                  Booking contact
                </h2>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                  We send your QR tickets, SMS updates, and receipts here.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FormField
                  control={control}
                  name="contactFirstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>First name</FormLabel>
                      <FormControl>
                        <Input
                          type="text"
                          autoComplete="given-name"
                          placeholder="e.g. Marie"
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
                      <FormLabel required>Last name</FormLabel>
                      <FormControl>
                        <Input
                          type="text"
                          autoComplete="family-name"
                          placeholder="e.g. Tchoupo"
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
                    <FormItem>
                      <FormLabel required>{t("phone")}</FormLabel>
                      <FormControl>
                        <CheckoutPhoneField
                          id="contactPhone"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          error={Boolean(fieldState.error)}
                        />
                      </FormControl>
                      {fieldState.error ? (
                        <FormMessage />
                      ) : (
                        <FormDescription>{t("phoneHint")}</FormDescription>
                      )}
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="contactEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("email")}</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          placeholder={t("emailPlaceholder")}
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

            <section className="space-y-5 border-b border-border pb-10">
              <div>
                <h2 className="font-heading text-2xl font-medium tracking-tight text-foreground">
                  {t("passengerTitle")} ({fields.length}{" "}
                  {fields.length === 1 ? "seat" : "seats"})
                </h2>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                  Enter each traveler&apos;s name, phone, and ticket category for
                  their seat.
                </p>
                {fields.length > 1 ? (
                  <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                    Each person needs their own details. Passenger 1 may match
                    the booking contact; everyone else is entered separately.
                  </p>
                ) : null}
              </div>

              <div className="space-y-8">
                {fields.map((field, index) => {
                  const isOptOpen = Boolean(expandedOptional[index]);
                  return (
                    <div
                      key={field.id}
                      className="space-y-4 border-t border-border pt-6 first:border-t-0 first:pt-0"
                    >
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-500 text-xs font-medium text-white">
                            <User size={14} weight="bold" aria-hidden="true" />
                          </span>
                          <span className="text-sm font-medium text-foreground">
                            Passenger {index + 1}
                          </span>
                          <span className="tabular-nums rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                            Seat {field.seatNumber}
                          </span>
                        </div>

                        {index === 0 && (
                          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground">
                            <Checkbox
                              checked={sameAsContact}
                              onCheckedChange={(checked) => {
                                const next = checked === true;
                                setSameAsContact(next);
                                if (next) copyContactOntoFirstPassenger();
                              }}
                            />
                            <span>Same as booking contact</span>
                          </label>
                        )}
                      </div>

                      {showTicketCategoryPicker ? (
                        <FormField
                          control={control}
                          name={`passengers.${index}.ticketCategoryId`}
                          render={({ field: catField }) => (
                            <FormItem>
                              <FormLabel>Ticket category</FormLabel>
                              <Select
                                value={catField.value || defaultTicketCategoryId}
                                onValueChange={catField.onChange}
                              >
                                <FormControl>
                                  <SelectTrigger className="h-11 rounded-md text-sm">
                                    <SelectValue placeholder="Select category" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {ticketCategories.map((cat) => (
                                    <SelectItem key={cat.id} value={cat.id}>
                                      <span className="inline-flex items-center gap-2">
                                        <span
                                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                                          style={{ backgroundColor: cat.color }}
                                          aria-hidden
                                        />
                                        {cat.name}
                                        <span className="tabular-nums text-muted-foreground">
                                          · {formatXAF(cat.priceMinor, locale)}
                                        </span>
                                      </span>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormDescription>
                                Fare type from the operator — not the bus class.
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ) : ticketCategories.length === 1 ? (
                        <p className="text-xs text-muted-foreground">
                          Ticket:{" "}
                          <span className="font-medium text-foreground">
                            {ticketCategories[0].name}
                          </span>{" "}
                          · {formatXAF(ticketCategories[0].priceMinor, locale)}
                        </p>
                      ) : null}

                      {index === 0 && sameAsContact ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <CheckCircle size={15} weight="fill" />
                            <span>Using booking contact details</span>
                          </span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          <FormField
                            control={control}
                            name={`passengers.${index}.firstName`}
                            render={({ field: paxField }) => (
                              <FormItem>
                                <FormLabel required>First name</FormLabel>
                                <FormControl>
                                  <Input
                                    type="text"
                                    placeholder="First name"
                                    className="h-11 rounded-md text-base"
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
                                <FormLabel required>Last name</FormLabel>
                                <FormControl>
                                  <Input
                                    type="text"
                                    placeholder="Last name"
                                    className="h-11 rounded-md text-base"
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
                            render={({ field: paxField, fieldState }) => (
                              <FormItem>
                                <FormLabel required>Phone number</FormLabel>
                                <FormControl>
                                  <CheckoutPhoneField
                                    id={`pax-phone-${index}`}
                                    value={paxField.value}
                                    onChange={paxField.onChange}
                                    onBlur={paxField.onBlur}
                                    error={Boolean(fieldState.error)}
                                    className="h-11"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedOptional((prev) => ({
                            ...prev,
                            [index]: !prev[index],
                          }))
                        }
                        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
                      >
                        <span>
                          {isOptOpen
                            ? "Hide ID & luggage details"
                            : "+ Add ID document, gender & luggage (optional)"}
                        </span>
                        <CaretDown
                          size={13}
                          weight="bold"
                          className={cn(
                            "transition-transform",
                            isOptOpen && "rotate-180"
                          )}
                        />
                      </button>

                      {isOptOpen && (
                        <div className="mt-3 grid grid-cols-1 gap-3 border-t border-dashed border-border pt-3 sm:grid-cols-2 lg:grid-cols-4">
                          <FormField
                            control={control}
                            name={`passengers.${index}.idDocType`}
                            render={({ field: paxField }) => (
                              <FormItem>
                                <FormLabel className="text-xs">ID type</FormLabel>
                                <Select
                                  value={paxField.value || "none"}
                                  onValueChange={(v) =>
                                    paxField.onChange(v === "none" ? "" : v)
                                  }
                                >
                                  <FormControl>
                                    <SelectTrigger className="h-10 rounded-lg text-sm">
                                      <SelectValue placeholder="None" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {ID_DOC_OPTIONS.map((option) => (
                                      <SelectItem
                                        key={option.value}
                                        value={option.value}
                                      >
                                        {option.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={control}
                            name={`passengers.${index}.idDocNumber`}
                            render={({ field: paxField }) => (
                              <FormItem>
                                <FormLabel className="text-xs">
                                  ID number
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    type="text"
                                    placeholder="e.g. CM-123456"
                                    className="h-10 rounded-lg text-sm"
                                    {...paxField}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={control}
                            name={`passengers.${index}.gender`}
                            render={({ field: paxField }) => (
                              <FormItem>
                                <FormLabel className="text-xs">Gender</FormLabel>
                                <Select
                                  value={paxField.value || "unspecified"}
                                  onValueChange={(v) =>
                                    paxField.onChange(
                                      v === "unspecified" ? "" : v
                                    )
                                  }
                                >
                                  <FormControl>
                                    <SelectTrigger className="h-10 rounded-lg text-sm">
                                      <SelectValue placeholder="Unspecified" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {GENDER_OPTIONS.map((option) => (
                                      <SelectItem
                                        key={option.value}
                                        value={option.value}
                                      >
                                        {option.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={control}
                            name={`passengers.${index}.luggageCount`}
                            render={({ field: paxField }) => (
                              <FormItem>
                                <FormLabel className="text-xs">
                                  Luggage bags
                                </FormLabel>
                                <Select
                                  value={String(paxField.value ?? 0)}
                                  onValueChange={(v) =>
                                    paxField.onChange(Number(v))
                                  }
                                >
                                  <FormControl>
                                    <SelectTrigger className="h-10 rounded-lg text-sm">
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {LUGGAGE_COUNT_OPTIONS.map((count) => (
                                      <SelectItem
                                        key={count}
                                        value={String(count)}
                                      >
                                        {count}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <FormField
                control={control}
                name="notes"
                render={({ field }) => (
                  <FormItem className="mt-6">
                    <FormLabel>Trip notes (optional)</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="Any special request for boarding"
                        className="h-11 rounded-md text-sm"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </section>
          </div>

          <aside>
            {selectedTrip ? (
              <BookingTripSummary
                trip={selectedTrip}
                seats={seatsToUse}
                subtotalMinor={subtotalMinor}
                serviceFeeMinor={serviceFeeMinor}
                totalMinor={totalMinor}
                appliedRules={appliedRules}
                cta={
                  <Button
                    type="submit"
                    size="lg"
                    fullWidth
                    disabled={holdExpired || tripDeparted}
                    className="h-12 rounded-md bg-primary-500 text-base font-medium text-white hover:bg-primary-600"
                  >
                    Continue to payment
                  </Button>
                }
              />
            ) : null}
          </aside>

          <div className="pb-safe fixed inset-x-0 bottom-[64px] z-30 border-t border-border bg-background/95 px-4 pt-3 backdrop-blur-md md:bottom-0 lg:hidden">
            <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  {seatsToUse.length}{" "}
                  {seatsToUse.length === 1 ? "seat" : "seats"} · incl. fee
                </div>
                <div className="tabular-nums font-heading text-lg font-medium text-foreground">
                  {formatXAF(totalMinor, locale)}
                </div>
              </div>
              <Button
                type="submit"
                size="lg"
                disabled={holdExpired || tripDeparted}
                className="h-12 rounded-md bg-primary-500 px-6 text-sm font-medium text-white hover:bg-primary-600"
              >
                Continue
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </main>
  );
}
