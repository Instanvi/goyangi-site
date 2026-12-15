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
import { ArrowLeft } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import {
  createOnlineBooking,
  updateOnlinePendingBooking,
} from "@/features/bookings/api/bookings.service";
import {
  primaryHoldContact,
  seatsMatchHold,
} from "@/features/bookings/lib/seat-hold";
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
import { CheckoutPhoneField } from "@/components/checkout/CheckoutPhoneField";
import { HoldTimer } from "@/components/checkout/HoldTimer";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import {
  formatXAF,
  generateIdempotencyKey,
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
    holdContact,
    idempotencyKey,
    latestBookingResponse,
    customer,
    passengersDraft,
    sameAsContact: storedSameAsContact,
    bookingNotes,
    restoreSelectedTrip,
    setCustomer,
    setPassengersDraft,
    setSeatHold,
    setHoldContact,
    upsertSavedBooking,
    startHoldTimer,
  } = useBookingStore();

  const seatsToUse = selectedSeats;
  const hydrated = useBookingStoreHydrated();
  const [holdExpired, setHoldExpired] = useState(false);
  const holdStartedRef = useRef(false);
  const tripFetchRef = useRef<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sameAsContact, setSameAsContact] = useState(storedSameAsContact);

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

  const onSubmit = async (data: PassengersFormValues) => {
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
    const passengersDraftPayload = data.passengers.map((p) => ({
      seatNumber: p.seatNumber,
      firstName: p.firstName.trim(),
      lastName: p.lastName.trim(),
      phone: normalizePhone(p.phone),
      gender: p.gender || undefined,
      idDocType: p.idDocType || undefined,
      idDocNumber: p.idDocNumber?.trim() || undefined,
      luggageCount: Number.isFinite(p.luggageCount) ? p.luggageCount : 0,
      ticketCategoryId: p.ticketCategoryId || undefined,
    }));
    const board = routeStopId(boardingStopId) || undefined;
    const alight = routeStopId(alightingStopId) || undefined;
    const passengersApiPayload = passengersDraftPayload.map((p) => ({
      ...p,
      boardingStopId: board,
      alightingStopId: alight,
    }));
    const notes = data.notes?.trim() || "";
    const nextContact = primaryHoldContact({
      email: customerPayload.email,
      phone: customerPayload.phone,
    });

    setCustomer(customerPayload);
    setPassengersDraft(passengersDraftPayload, { sameAsContact, notes });

    setSubmitting(true);
    try {
      const pending =
        latestBookingResponse?.booking.status === "pending"
          ? latestBookingResponse.booking
          : null;
      const holdMatches =
        pending &&
        holdContact &&
        seatsMatchHold(selectedSeats, pending.tickets);

      if (holdMatches && pending && holdContact) {
        const updated = await updateOnlinePendingBooking(pending.reference, {
          contact: holdContact,
          customer: customerPayload,
          passengers: passengersApiPayload,
          notes: notes || undefined,
        });
        upsertSavedBooking(updated);
        if (nextContact) setHoldContact(nextContact);
        if (updated.expiresAt) {
          useBookingStore.setState({
            holdExpiresAt: new Date(updated.expiresAt).getTime(),
            latestBookingResponse: {
              ...(latestBookingResponse ?? {
                payment: null,
                checkoutUrl: null,
                instructions: null,
              }),
              booking: updated,
            },
          });
        }
      } else {
        const key = idempotencyKey ?? generateIdempotencyKey();
        useBookingStore.setState({ idempotencyKey: key });
        const response = await createOnlineBooking({
          tripId: selectedTrip.id,
          organizationId: selectedTrip.organizationId,
          channel: "online",
          mode: "reserve",
          holdMinutes: 15,
          idempotencyKey: key,
          customer: customerPayload,
          passengers: passengersApiPayload,
          notes: notes || undefined,
        });
        setSeatHold({
          response,
          holdContact:
            nextContact ||
            response.booking.customer.email ||
            response.booking.customer.phone ||
            holdContact ||
            "",
        });
      }

      router.push(`/${locale}/booking/${tripId}/checkout`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not save passenger details. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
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

      <div className="mb-4 mt-2">
        <h1 className="font-heading text-lg font-semibold text-foreground sm:text-xl">
          Your details
        </h1>
      </div>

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
                      <FormLabel required>First name</FormLabel>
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
                      <FormLabel required>Last name</FormLabel>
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
                      <FormLabel required>Phone</FormLabel>
                      <FormControl>
                        <CheckoutPhoneField
                          id="contactPhone"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          error={Boolean(fieldState.error)}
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
                      <FormLabel>Email (optional)</FormLabel>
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
                {fields.length > 1 ? (
                  <h2 className="text-sm font-medium text-foreground">
                    Other passengers
                  </h2>
                ) : null}

                <div className="space-y-6">
                  {fields.map((field, index) => {
                    const hidePaxFields = index === 0 && sameAsContact;
                    if (hidePaxFields && !showTicketCategoryPicker) {
                      return null;
                    }
                    return (
                      <div key={field.id} className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-medium text-foreground">
                            Seat {field.seatNumber}
                            {index === 0 ? " · you" : ` · passenger ${index + 1}`}
                          </span>
                          {index === 0 ? (
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                              <Checkbox
                                checked={sameAsContact}
                                onCheckedChange={(checked) => {
                                  const next = checked === true;
                                  setSameAsContact(next);
                                  if (next) copyContactOntoFirstPassenger();
                                }}
                              />
                              <span>Same as above</span>
                            </label>
                          ) : null}
                        </div>

                        {showTicketCategoryPicker ? (
                          <FormField
                            control={control}
                            name={`passengers.${index}.ticketCategoryId`}
                            render={({ field: catField }) => (
                              <FormItem>
                                <FormLabel>Ticket</FormLabel>
                                <Select
                                  value={
                                    catField.value || defaultTicketCategoryId
                                  }
                                  onValueChange={catField.onChange}
                                >
                                  <FormControl>
                                    <SelectTrigger className="h-11 rounded-md text-sm">
                                      <SelectValue placeholder="Select" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {ticketCategories.map((cat) => (
                                      <SelectItem key={cat.id} value={cat.id}>
                                        {cat.name} ·{" "}
                                        {formatXAF(cat.priceMinor, locale)}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        ) : null}

                        {!hidePaxFields ? (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <FormField
                              control={control}
                              name={`passengers.${index}.firstName`}
                              render={({ field: paxField }) => (
                                <FormItem>
                                  <FormLabel required>First name</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="text"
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
                                  <FormLabel required>Phone</FormLabel>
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
                        ) : null}
                      </div>
                    );
                  })}
                </div>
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
                totalMinor={totalMinor}
                appliedRules={appliedRules}
                cta={
                  <Button
                    type="submit"
                    size="lg"
                    fullWidth
                    disabled={holdExpired || tripDeparted || submitting}
                    className="h-12 rounded-md bg-primary-500 text-base font-medium text-white hover:bg-primary-600"
                  >
                    {submitting ? "Saving…" : "Continue to payment"}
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
                disabled={holdExpired || tripDeparted || submitting}
                className="h-12 rounded-md bg-primary-500 px-6 text-sm font-medium text-white hover:bg-primary-600"
              >
                {submitting ? "Saving…" : "Continue"}
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </main>
  );
}
