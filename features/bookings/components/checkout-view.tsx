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
import Image from "next/image";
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
  Lock,
  ShieldCheck,
  QrCode,
  Headset,
  User,
  CaretDown,
  CheckCircle,
  CreditCard,
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createOnlineBooking } from "@/features/bookings/api/bookings.service";
import { getTripById } from "@/features/trips/api/trips.service";
import { getTripSeats } from "@/features/seats/api/seats.service";
import { useBookingStore } from "@/store/booking";
import { useAuthStore } from "@/store/auth";
import { BookingStepper } from "@/components/checkout/BookingStepper";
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
import { ChosenStops } from "@/components/seat-map/ChosenStops";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import type {
  IdDocType,
  PaymentMethod,
  PaymentProvider,
  PassengerGender,
} from "@/lib/types";
import {
  cn,
  formatDate,
  formatTime,
  formatXAF,
  generateIdempotencyKey,
  hasDeparted,
  isValidCameroonPhone,
  isValidPhone,
  normalizePhone,
  routeStopId,
} from "@/lib/utils";

const SERVICE_FEE_PER_PAX_MINOR = 300;

const passengerEntrySchema = z.object({
  seatNumber: z.string().min(1),
  firstName: z.string().min(2, "First name is required"),
  lastName: z.string().min(2, "Last name is required"),
  phone: z
    .string()
    .refine(isValidPhone, "Enter a valid phone number"),
  gender: z.enum(["", "male", "female", "other"]).optional(),
  idDocType: z.enum(["", "national_id", "passport", "driver_license"]).optional(),
  idDocNumber: z.string().optional(),
  luggageCount: z.number().int().min(0).max(5),
  ticketCategoryId: z.string().optional(),
});

const checkoutSchema = z.object({
  contactFirstName: z.string().min(2, "First name is required"),
  contactLastName: z.string().min(2, "Last name is required"),
  contactPhone: z
    .string()
    .refine(isValidPhone, "Enter a valid phone number"),
  contactEmail: z.string().email("Invalid email").optional().or(z.literal("")),
  passengers: z.array(passengerEntrySchema).min(1),
  paymentPhone: z.string().optional(),
  notes: z.string().max(300).optional(),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

type CheckoutFieldPath =
  | "contactFirstName"
  | "contactLastName"
  | "contactPhone"
  | "contactEmail"
  | `passengers.${number}.firstName`
  | `passengers.${number}.lastName`
  | `passengers.${number}.phone`;

function firstCheckoutError(
  formErrors: FieldErrors<CheckoutFormValues>,
  usingContactForFirstPassenger: boolean
): { message: string; name: CheckoutFieldPath } | null {
  const contactFields = [
    "contactFirstName",
    "contactLastName",
    "contactPhone",
    "contactEmail",
  ] as const;

  for (const key of contactFields) {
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
      name: CheckoutFieldPath;
    }[] = [
      {
        key: "firstName",
        name: hidden
          ? "contactFirstName"
          : `passengers.${index}.firstName`,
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

export default function CheckoutPage({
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
    idempotencyKey,
    customer,
    paymentMethod,
    paymentProvider,
    restoreSelectedTrip,
    checkoutMode,
    setCheckoutMode,
    setCustomer,
    setPaymentSelection,
    setLatestBookingResponse,
    startHoldTimer,
  } = useBookingStore();

  const seatsToUse = selectedSeats;
  const hydrated = useBookingStoreHydrated();
  const [holdExpired, setHoldExpired] = useState(false);
  const holdStartedRef = useRef(false);
  const tripFetchRef = useRef<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sameAsContact, setSameAsContact] = useState(true);
  const [expandedOptional, setExpandedOptional] = useState<Record<number, boolean>>({});
  const [paymentPhoneError, setPaymentPhoneError] = useState<string | null>(null);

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

  // Hydrate trip if user refreshed directly on checkout — never clear seats
  useEffect(() => {
    if (!hydrated) return;
    if (selectedTrip?.id === tripId) return;
    if (tripFetchRef.current === tripId) return;
    tripFetchRef.current = tripId;
    void getTripById(tripId).then((trip) => {
      if (trip) restoreSelectedTrip(trip);
    });
  }, [hydrated, selectedTrip?.id, tripId, restoreSelectedTrip]);

  // Start the seat hold once. Do not restart it when the trip object changes.
  useEffect(() => {
    if (!hydrated || holdStartedRef.current) return;
    holdStartedRef.current = true;
    if (!holdExpiresAt) startHoldTimer(15);
  }, [hydrated, holdExpiresAt, startHoldTimer]);

  const markHoldExpired = useCallback(() => {
    setHoldExpired(true);
  }, []);

  // No fake seat fallback — send the user back to pick seats
  useEffect(() => {
    if (!hydrated) return;
    if (selectedSeats.length > 0) return;
    toast.error("Select your seats to continue checkout.");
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

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      contactFirstName: defaultFirst,
      contactLastName: defaultLast,
      contactPhone: defaultPhone,
      contactEmail: defaultEmail,
      paymentPhone: defaultPhone,
      notes: "",
      passengers: seatsToUse.map((seat, idx) => ({
        seatNumber: seat,
        firstName: idx === 0 ? defaultFirst : "",
        lastName: idx === 0 ? defaultLast : "",
        phone: idx === 0 ? defaultPhone : "",
        gender: "",
        idDocType: "",
        idDocNumber: "",
        luggageCount: 0,
        ticketCategoryId: "",
      })),
    },
  });

  const { control, handleSubmit, getValues, setValue, setFocus, watch } = form;

  const { fields, replace } = useFieldArray({
    control,
    name: "passengers",
  });

  // Keep passenger cards synced if selectedSeats changes
  const seatsKey = seatsToUse.join(",");
  useEffect(() => {
    const current = getValues("passengers");
    const contact = getValues();
    if (
      current.length !== seatsToUse.length ||
      current.some((p, i) => p.seatNumber !== seatsToUse[i])
    ) {
      replace(
        seatsToUse.map((seat, idx) => ({
          seatNumber: seat,
          firstName:
            current[idx]?.firstName ?? (idx === 0 ? contact.contactFirstName : ""),
          lastName:
            current[idx]?.lastName ?? (idx === 0 ? contact.contactLastName : ""),
          phone: current[idx]?.phone ?? (idx === 0 ? contact.contactPhone : ""),
          gender: current[idx]?.gender ?? "",
          idDocType: current[idx]?.idDocType ?? "",
          idDocNumber: current[idx]?.idDocNumber ?? "",
          luggageCount: current[idx]?.luggageCount ?? 0,
          ticketCategoryId:
            current[idx]?.ticketCategoryId ?? defaultTicketCategoryId,
        }))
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

  const watchedPassengers = watch("passengers");

  // Default ticket category once categories load
  useEffect(() => {
    if (!defaultTicketCategoryId) return;
    const current = getValues("passengers");
    let changed = false;
    const next = current.map((p) => {
      if (p.ticketCategoryId) return p;
      changed = true;
      return { ...p, ticketCategoryId: defaultTicketCategoryId };
    });
    if (changed) {
      for (let i = 0; i < next.length; i += 1) {
        if (!current[i]?.ticketCategoryId) {
          setValue(`passengers.${i}.ticketCategoryId`, defaultTicketCategoryId);
        }
      }
    }
  }, [defaultTicketCategoryId, getValues, setValue, seatsToUse.length]);

  const fareByCategoryId = useMemo(() => {
    const map = new Map<string, number>();
    for (const cat of ticketCategories) {
      map.set(cat.id, cat.priceMinor);
    }
    return map;
  }, [ticketCategories]);

  const unitPriceMinor = segmentPriceMinor ?? selectedTrip?.priceMinor ?? 5000;
  const subtotalMinor = (watchedPassengers ?? []).reduce((sum, p) => {
    const catPrice = p.ticketCategoryId
      ? fareByCategoryId.get(p.ticketCategoryId)
      : undefined;
    return sum + (catPrice ?? unitPriceMinor);
  }, 0);
  const serviceFeeMinor = SERVICE_FEE_PER_PAX_MINOR * seatsToUse.length;
  const totalMinor = subtotalMinor + serviceFeeMinor;
  const showTicketCategoryPicker = ticketCategories.length > 1;

  const isMobileMoney = paymentMethod === "mobile_money";
  const tripDeparted = Boolean(
    selectedTrip && hasDeparted(selectedTrip.departureAt)
  );

  const onSubmit = async (data: CheckoutFormValues) => {
    if (!selectedTrip || holdExpired || tripDeparted) {
      if (tripDeparted) {
        toast.error(t("tripDeparted"));
      }
      return;
    }
    if (selectedSeats.length === 0) {
      toast.error("Select your seats to continue checkout.");
      router.replace(
        `/${locale}/booking/${tripId}/seats?pax=${Math.max(1, passengerCount)}`
      );
      return;
    }
    setPaymentPhoneError(null);

    if (checkoutMode === "book" && isMobileMoney) {
      const payerPhone = (data.paymentPhone || "").trim();
      if (!isValidCameroonPhone(payerPhone)) {
        const message = `Enter a valid ${paymentProvider === "orange_money" ? "Orange Money" : "MTN MoMo"} number (+237 6XX XXX XXX)`;
        setPaymentPhoneError(message);
        toast.error(message);
        const paymentPhoneField = document.getElementById("paymentPhone");
        paymentPhoneField?.scrollIntoView({ behavior: "smooth", block: "center" });
        if (paymentPhoneField instanceof HTMLElement) {
          paymentPhoneField.focus({ preventScroll: true });
        }
        return;
      }
    }

    setSubmitting(true);
    try {
      const contactPhone = normalizePhone(data.contactPhone);
      const customerPayload = {
        firstName: data.contactFirstName.trim(),
        lastName: data.contactLastName.trim(),
        phone: contactPhone,
        email: data.contactEmail?.trim() || undefined,
        nationality: "CM",
        preferredLanguage: (locale === "fr" ? "fr" : "en") as "en" | "fr",
      };
      setCustomer(customerPayload);

      const passengersSource = data.passengers.map((p, idx) =>
        idx === 0 && sameAsContact
          ? {
              ...p,
              firstName: data.contactFirstName,
              lastName: data.contactLastName,
              phone: data.contactPhone,
            }
          : p
      );

      const passengersPayload = passengersSource.map((p) => ({
        firstName: p.firstName.trim(),
        lastName: p.lastName.trim(),
        seatNumber: p.seatNumber,
        phone: normalizePhone(p.phone),
        gender: (p.gender || undefined) as PassengerGender | undefined,
        idDocType: (p.idDocType || undefined) as IdDocType | undefined,
        idDocNumber: p.idDocNumber?.trim() || undefined,
        boardingStopId: routeStopId(boardingStopId),
        alightingStopId: routeStopId(alightingStopId),
        luggageCount: Number.isFinite(p.luggageCount) ? p.luggageCount : 0,
        ...(p.ticketCategoryId
          ? { ticketCategoryId: p.ticketCategoryId }
          : {}),
      }));

      const returnUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}/${locale}/booking/${selectedTrip.id}/ticket`
          : undefined;

      const paymentPhone = isMobileMoney
        ? normalizePhone(data.paymentPhone || data.contactPhone)
        : undefined;

      const response = await createOnlineBooking({
        tripId: selectedTrip.id,
        organizationId: selectedTrip.organizationId,
        channel: "online",
        customer: customerPayload,
        passengers: passengersPayload,
        ...(checkoutMode === "book"
          ? {
              payment: {
                method: paymentMethod,
                provider: paymentProvider,
                phoneNumber: paymentPhone,
                returnUrl,
              },
            }
          : {}),
        holdMinutes: 15,
        idempotencyKey: idempotencyKey ?? generateIdempotencyKey(),
        notes: data.notes?.trim() || undefined,
      });

      if (checkoutMode === "book" && !response.payment && !response.checkoutUrl) {
        toast.error(
          response.instructions ||
            "Payment could not be started. Please try again."
        );
        return;
      }

      setLatestBookingResponse(response);
      if (response.checkoutUrl) {
        window.location.assign(response.checkoutUrl);
        return;
      }
      toast.success(
        response.instructions ||
          (checkoutMode === "reserve"
            ? "Seats held. Complete payment before the hold expires."
            : "Booking created! Check your ticket status.")
      );
      router.push(`/${locale}/booking/${selectedTrip.id}/ticket`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Payment could not be completed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalid = (formErrors: FieldErrors<CheckoutFormValues>) => {
    const first = firstCheckoutError(formErrors, sameAsContact);
    toast.error(first?.message ?? "Check the form and try again.");
    if (!first) return;
    setFocus(first.name);
  };

  const submitCheckout = handleSubmit(onSubmit, onInvalid);

  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (sameAsContact && getValues("passengers").length > 0) {
      copyContactOntoFirstPassenger();
    }
    void submitCheckout(event);
  };

  if (hydrated && seatsToUse.length === 0) {
    return (
      <main className="mx-auto flex min-h-[40vh] w-full max-w-xl items-center justify-center px-4 py-16 text-center text-sm text-muted-foreground">
        Redirecting to seat selection…
      </main>
    );
  }

  const paymentOptions: {
    key: string;
    method: PaymentMethod;
    provider: PaymentProvider;
    title: string;
    desc: string;
    logos: { src: string; alt: string }[];
  }[] = [
    {
      key: "mtn_momo",
      method: "mobile_money",
      provider: "mtn_momo",
      title: t("mtnMomo"),
      desc: t("mtnDesc"),
      logos: [{ src: "/images/payments/mtn.png", alt: "MTN Mobile Money" }],
    },
    {
      key: "orange_money",
      method: "mobile_money",
      provider: "orange_money",
      title: t("orangeMoney"),
      desc: t("orangeDesc"),
      logos: [{ src: "/images/payments/orange.png", alt: "Orange Money" }],
    },
    {
      key: "stripe",
      method: "card",
      provider: "stripe",
      title: t("card"),
      desc: t("cardDesc"),
      logos: [
        { src: "/images/payments/visa.png", alt: "Visa" },
        { src: "/images/payments/card.png", alt: "Mastercard / Debit Card" },
      ],
    },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-8 sm:px-6 lg:pb-20 lg:px-8">
      <BookingStepper currentStep={3} />

      <div className="mb-8 mt-2">
        <h1 className="font-heading text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          Checkout
        </h1>
        <p className="mt-2 max-w-xl text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
          Confirm travelers, choose how to pay, and finish your booking.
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
        {/* Left: Booking Contact + Per-Seat Passengers + Payment */}
        <div className="space-y-10">
          {/* 1. Primary Booking Contact (customer DTO) */}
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

          {/* 2. Per-Seat Passenger Details (passengers[] DTO — 1 card per seat) */}
          <section className="space-y-5 border-b border-border pb-10">
            <div>
              <h2 className="font-heading text-2xl font-medium tracking-tight text-foreground">
                {t("passengerTitle")} ({fields.length}{" "}
                {fields.length === 1 ? "seat" : "seats"})
              </h2>
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                Enter each traveler&apos;s name, phone, and ticket category for their seat.
              </p>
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
                        <span className="text-[11px] opacity-80">
                          Uncheck above to enter a different traveler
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
                                  id={`pax-first-${index}`}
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
                                  id={`pax-last-${index}`}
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

                    {/* Optional ID / Gender / Luggage toggle */}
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
                        className={cn("transition-transform", isOptOpen && "rotate-180")}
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
                              <FormLabel className="text-xs">ID number</FormLabel>
                              <FormControl>
                                <Input
                                  id={`pax-idnum-${index}`}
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

          {/* 3. Payment Method with MoMo / Orange / Visa Images & Payer MoMo Number */}
          <section className="space-y-5">
            <div>
              <h2 className="font-heading text-2xl font-medium tracking-tight text-foreground">
                {t("paymentTitle")}
              </h2>
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                Choose MTN MoMo, Orange Money, or card. Enter your MoMo number when
                paying with mobile money.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-md border border-border p-1">
              <button
                type="button"
                onClick={() => setCheckoutMode("book")}
                className={cn(
                  "rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  checkoutMode === "book"
                    ? "bg-primary-500 text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t("modePayNow")}
              </button>
              <button
                type="button"
                onClick={() => setCheckoutMode("reserve")}
                className={cn(
                  "rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  checkoutMode === "reserve"
                    ? "bg-primary-500 text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t("modeHold")}
              </button>
            </div>

            {checkoutMode === "reserve" ? (
              <div className="rounded-md border border-border bg-muted/30 p-4 text-sm text-neutral-700 dark:text-neutral-300">
                {t("reserveNotice")}
              </div>
            ) : (
              <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {paymentOptions.map((opt) => {
                const active =
                  paymentMethod === opt.method && paymentProvider === opt.provider;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setPaymentSelection(opt.method, opt.provider);
                      setPaymentPhoneError(null);
                    }}
                    aria-pressed={active}
                    className={cn(
                      "relative flex min-h-[108px] flex-col items-start justify-between rounded-md border p-4 text-left transition-colors",
                      active
                        ? "border-primary-500 bg-primary-50/60 dark:bg-primary-950/40"
                        : "border-border bg-background hover:border-primary-300"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {opt.logos.map((logo) => (
                          <Image
                            key={logo.src}
                            src={logo.src}
                            alt={logo.alt}
                            width={48}
                            height={22}
                            className="h-5 w-auto object-contain"
                          />
                        ))}
                      </div>
                      {active && (
                        <CheckCircle
                          size={18}
                          weight="fill"
                          className="shrink-0 text-primary-600 dark:text-primary-400"
                        />
                      )}
                    </div>

                    <div className="mt-3">
                      <div className="text-sm font-medium text-foreground">
                        {opt.title}
                      </div>
                      <div className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                        {opt.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Dedicated MoMo / Orange Money Phone Number Input */}
            {isMobileMoney ? (
              <div className="rounded-md border border-border bg-muted/20 p-5">
                <FormField
                  control={control}
                  name="paymentPhone"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <FormLabel
                          required
                          className="font-medium text-foreground"
                        >
                          {paymentProvider === "orange_money"
                            ? "Orange Money phone number"
                            : "MTN MoMo phone number"}
                        </FormLabel>
                        <button
                          type="button"
                          onClick={() => {
                            setValue("paymentPhone", getValues("contactPhone"));
                            setPaymentPhoneError(null);
                          }}
                          className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
                        >
                          Use booking contact number
                        </button>
                      </div>
                      <FormControl>
                        <CheckoutPhoneField
                          id="paymentPhone"
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          error={
                            Boolean(fieldState.error) ||
                            Boolean(paymentPhoneError)
                          }
                          onValueChange={() => setPaymentPhoneError(null)}
                        />
                      </FormControl>
                      {paymentPhoneError || fieldState.error ? (
                        <FormMessage>
                          {paymentPhoneError || undefined}
                        </FormMessage>
                      ) : (
                        <FormDescription>
                          {`Approve the USSD push prompt sent to this ${
                            paymentProvider === "orange_money"
                              ? "Orange Money"
                              : "MTN MoMo"
                          } number to confirm your seats.`}
                        </FormDescription>
                      )}
                    </FormItem>
                  )}
                />
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-md border border-border bg-muted/20 p-4 text-sm text-neutral-600 dark:text-neutral-400">
                <CreditCard
                  size={20}
                  weight="duotone"
                  className="shrink-0 text-primary-500"
                />
                <span>
                  You will be redirected to our secure Visa &amp; Mastercard checkout
                  to complete payment for{" "}
                  <span className="font-medium text-foreground">
                    {formatXAF(totalMinor, locale)}
                  </span>
                  .
                </span>
              </div>
            )}
              </>
            )}
          </section>
        </div>

        {/* Right: Sticky Price Breakdown & Pay CTA */}
        <aside>
          <div className="sticky top-24 space-y-5 rounded-md border border-border p-6">
            <h2 className="font-heading text-lg font-medium text-foreground">
              {t("priceBreakdown")}
            </h2>

            {selectedTrip && (
              <div className="space-y-1.5 text-sm">
                <div className="font-medium text-foreground">
                  {selectedTrip.originCity} → {selectedTrip.destinationCity}
                </div>
                <div className="text-xs text-neutral-600 dark:text-neutral-400">
                  {selectedTrip.organizationName} ·{" "}
                  {formatDate(selectedTrip.departureAt, locale)} ·{" "}
                  {formatTime(selectedTrip.departureAt, locale)}
                </div>
                <div className="pt-1 text-sm font-medium text-primary-600 dark:text-primary-400">
                  Seats: {seatsToUse.join(", ")} ({seatsToUse.length}{" "}
                  {seatsToUse.length === 1 ? "passenger" : "passengers"})
                </div>
                <ChosenStops trip={selectedTrip} compact />
              </div>
            )}

            <div className="space-y-3 border-t border-border pt-5 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">
                  {t("baseFare", { count: seatsToUse.length })}
                </span>
                <span className="tabular-nums font-medium text-foreground">
                  {formatXAF(subtotalMinor, locale)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">
                  {t("serviceFee")}
                </span>
                <span className="tabular-nums font-medium text-foreground">
                  {formatXAF(serviceFeeMinor, locale)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-4 text-base font-medium">
                <span>{t("totalToPay")}</span>
                <span className="tabular-nums text-primary-600 dark:text-primary-400">
                  {formatXAF(totalMinor, locale)}
                </span>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={submitting}
              disabled={holdExpired || tripDeparted}
              className="h-12 rounded-md bg-primary-500 text-base font-medium text-white hover:bg-primary-600"
            >
              {!submitting && <Lock size={18} weight="bold" aria-hidden="true" />}
              <span>
                {submitting
                  ? t("processing")
                  : checkoutMode === "book"
                    ? t("payNow", { amount: formatXAF(totalMinor, locale) })
                    : t("holdNow", { amount: formatXAF(totalMinor, locale) })}
              </span>
            </Button>

            <div className="flex items-center justify-center gap-3 pt-1">
              <Image
                src="/images/payments/mtn.png"
                alt="MTN Mobile Money"
                width={38}
                height={18}
                className="h-4 w-auto object-contain"
              />
              <Image
                src="/images/payments/orange.png"
                alt="Orange Money"
                width={38}
                height={18}
                className="h-4 w-auto object-contain"
              />
              <Image
                src="/images/payments/visa.png"
                alt="Visa"
                width={36}
                height={18}
                className="h-3.5 w-auto object-contain"
              />
              <Image
                src="/images/payments/card.png"
                alt="Debit and credit cards"
                width={26}
                height={18}
                className="h-4 w-auto object-contain"
              />
            </div>

            <div className="space-y-2.5 border-t border-border pt-5 text-xs text-neutral-600 dark:text-neutral-400">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-600" />
                <span>{t("trustSecure")}</span>
              </div>
              <div className="flex items-center gap-2">
                <QrCode size={16} className="text-primary-500" />
                <span>{t("trustInstant")}</span>
              </div>
              <div className="flex items-center gap-2">
                <Headset size={16} className="text-primary-500" />
                <span>{t("trustSupport")}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Sticky Thumb-Zone Pay Bar */}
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
              loading={submitting}
              disabled={holdExpired || tripDeparted}
              className="h-12 rounded-md bg-primary-500 px-6 text-sm font-medium text-white hover:bg-primary-600"
            >
              {!submitting && <Lock size={16} weight="bold" aria-hidden="true" />}
              <span>
                {submitting
                  ? t("processing")
                  : checkoutMode === "book"
                    ? t("payNow", { amount: formatXAF(totalMinor, locale) })
                    : t("holdNow", { amount: formatXAF(totalMinor, locale) })}
              </span>
            </Button>
          </div>
        </div>
      </form>
      </Form>
    </main>
  );
}
