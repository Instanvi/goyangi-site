"use client";

import { use, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useFieldArray, useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Lock,
  ShieldCheck,
  QrCode,
  Headset,
  User,
  DeviceMobile,
  CaretDown,
  CheckCircle,
  CreditCard,
} from "@phosphor-icons/react";
import { createOnlineBooking } from "@/features/bookings/api/bookings.service";
import { getTripById } from "@/features/trips/api/trips.service";
import { useBookingStore } from "@/store/booking";
import { useAuthStore } from "@/store/auth";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

function firstCheckoutError(
  formErrors: FieldErrors<CheckoutFormValues>,
  usingContactForFirstPassenger: boolean
): { message: string; fieldId: string } | null {
  const contactFields = [
    ["contactFirstName", "contactFirstName"],
    ["contactLastName", "contactLastName"],
    ["contactPhone", "contactPhone"],
    ["contactEmail", "contactEmail"],
  ] as const;

  for (const [key, fieldId] of contactFields) {
    const message = formErrors[key]?.message;
    if (typeof message === "string" && message) {
      return { message, fieldId };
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
      fieldId: string;
    }[] = [
      {
        key: "firstName",
        fieldId: hidden ? "contactFirstName" : `pax-first-${index}`,
      },
      {
        key: "lastName",
        fieldId: hidden ? "contactLastName" : `pax-last-${index}`,
      },
      {
        key: "phone",
        fieldId: hidden ? "contactPhone" : `pax-phone-${index}`,
      },
    ];
    for (const check of checks) {
      const message = passenger[check.key]?.message;
      if (typeof message === "string" && message) {
        return {
          message: hidden ? message : `Passenger ${index + 1}: ${message}`,
          fieldId: check.fieldId,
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

  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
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
      })),
    },
  });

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

  const unitPriceMinor = segmentPriceMinor ?? selectedTrip?.priceMinor ?? 5000;
  const subtotalMinor = unitPriceMinor * seatsToUse.length;
  const serviceFeeMinor = SERVICE_FEE_PER_PAX_MINOR * seatsToUse.length;
  const totalMinor = subtotalMinor + serviceFeeMinor;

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

    if (isMobileMoney) {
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
      const customerPayload = {
        firstName: data.contactFirstName.trim(),
        lastName: data.contactLastName.trim(),
        phone: data.contactPhone.trim(),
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
        phone: p.phone.trim(),
        gender: (p.gender || undefined) as PassengerGender | undefined,
        idDocType: (p.idDocType || undefined) as IdDocType | undefined,
        idDocNumber: p.idDocNumber?.trim() || undefined,
        boardingStopId: routeStopId(boardingStopId),
        alightingStopId: routeStopId(alightingStopId),
        luggageCount: Number.isFinite(p.luggageCount) ? p.luggageCount : 0,
      }));

      const returnUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}/${locale}/booking/${selectedTrip.id}/ticket`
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
                phoneNumber: isMobileMoney
                  ? (data.paymentPhone || data.contactPhone).trim()
                  : undefined,
                returnUrl,
              },
            }
          : {}),
        holdMinutes: 15,
        idempotencyKey: idempotencyKey ?? generateIdempotencyKey(),
        notes: data.notes?.trim() || undefined,
      });

      setLatestBookingResponse(response);
      if (response.checkoutUrl && typeof window !== "undefined") {
        window.location.href = response.checkoutUrl;
        return;
      }
      toast.success(
        response.instructions || "Booking created! Check your ticket status."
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
    const field = document.getElementById(first.fieldId);
    field?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (field instanceof HTMLElement) field.focus({ preventScroll: true });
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
    <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:pb-16 lg:px-8">
      <BookingStepper currentStep={3} />

      {tripDeparted && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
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

      <form
        onSubmit={onFormSubmit}
        className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]"
      >
        {/* Left: Booking Contact + Per-Seat Passengers + Payment */}
        <div className="space-y-6">
          {/* 1. Primary Booking Contact (customer DTO) */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
                  Booking contact
                </h1>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  We send your QR tickets, SMS updates, and receipts here.
                </p>
              </div>
              <span className="rounded-full bg-primary-50 px-2.5 py-1 text-[11px] font-bold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300">
                Step 1 of 3
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="contactFirstName" required>
                  First name
                </Label>
                <Input
                  id="contactFirstName"
                  type="text"
                  autoComplete="given-name"
                  placeholder="e.g. Marie"
                  error={Boolean(errors.contactFirstName)}
                  helperText={errors.contactFirstName?.message}
                  className="h-12 rounded-xl text-base"
                  {...register("contactFirstName")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contactLastName" required>
                  Last name
                </Label>
                <Input
                  id="contactLastName"
                  type="text"
                  autoComplete="family-name"
                  placeholder="e.g. Tchoupo"
                  error={Boolean(errors.contactLastName)}
                  helperText={errors.contactLastName?.message}
                  className="h-12 rounded-xl text-base"
                  {...register("contactLastName")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contactPhone" required>
                  {t("phone")}
                </Label>
                <CheckoutPhoneField
                  control={control}
                  name="contactPhone"
                  id="contactPhone"
                  error={Boolean(errors.contactPhone)}
                  helperText={errors.contactPhone?.message || t("phoneHint")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contactEmail">{t("email")}</Label>
                <Input
                  id="contactEmail"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder={t("emailPlaceholder")}
                  error={Boolean(errors.contactEmail)}
                  helperText={errors.contactEmail?.message}
                  className="h-12 rounded-xl text-base"
                  {...register("contactEmail")}
                />
              </div>
            </div>
          </section>

          {/* 2. Per-Seat Passenger Details (passengers[] DTO — 1 card per seat) */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
                  {t("passengerTitle")} ({fields.length}{" "}
                  {fields.length === 1 ? "seat" : "seats"})
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Enter each traveler&apos;s full name and phone number for their seat ticket.
                </p>
              </div>
              <span className="rounded-full bg-primary-50 px-2.5 py-1 text-[11px] font-bold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300">
                Step 2 of 3
              </span>
            </div>

            <div className="mt-4 space-y-4">
              {fields.map((field, index) => {
                const paxErrors = errors.passengers?.[index];
                const isOptOpen = Boolean(expandedOptional[index]);
                return (
                  <div
                    key={field.id}
                    className="rounded-xl border border-border bg-background/60 p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-500 text-xs font-bold text-white">
                          <User size={14} weight="bold" aria-hidden="true" />
                        </span>
                        <span className="text-sm font-bold text-foreground">
                          Passenger {index + 1}
                        </span>
                        <span className="tabular-nums rounded-md bg-primary-50 px-2 py-0.5 text-xs font-bold text-primary-700 dark:bg-primary-950/70 dark:text-primary-300">
                          Seat {field.seatNumber}
                        </span>
                      </div>

                      {index === 0 && (
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
                          <input
                            type="checkbox"
                            checked={sameAsContact}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setSameAsContact(checked);
                              if (checked) copyContactOntoFirstPassenger();
                            }}
                            className="h-4 w-4 rounded border-border accent-primary-500"
                          />
                          <span>Same as booking contact</span>
                        </label>
                      )}
                    </div>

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
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                        <div className="space-y-1.5">
                          <Label htmlFor={`pax-first-${index}`} required>
                            First name
                          </Label>
                          <Input
                            id={`pax-first-${index}`}
                            type="text"
                            placeholder="First name"
                            error={Boolean(paxErrors?.firstName)}
                            helperText={paxErrors?.firstName?.message}
                            className="h-11 rounded-xl text-base"
                            {...register(`passengers.${index}.firstName`)}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor={`pax-last-${index}`} required>
                            Last name
                          </Label>
                          <Input
                            id={`pax-last-${index}`}
                            type="text"
                            placeholder="Last name"
                            error={Boolean(paxErrors?.lastName)}
                            helperText={paxErrors?.lastName?.message}
                            className="h-11 rounded-xl text-base"
                            {...register(`passengers.${index}.lastName`)}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor={`pax-phone-${index}`} required>
                            Phone number
                          </Label>
                          <CheckoutPhoneField
                            control={control}
                            name={`passengers.${index}.phone`}
                            id={`pax-phone-${index}`}
                            error={Boolean(paxErrors?.phone)}
                            helperText={paxErrors?.phone?.message}
                            className="h-11"
                          />
                        </div>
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
                        <div className="space-y-1">
                          <Label htmlFor={`pax-idtype-${index}`} className="text-xs">
                            ID type
                          </Label>
                          <select
                            id={`pax-idtype-${index}`}
                            {...register(`passengers.${index}.idDocType`)}
                            className="h-10 w-full rounded-lg border border-input-border bg-background px-2.5 text-sm text-foreground outline-none focus:border-primary-500"
                          >
                            <option value="">None</option>
                            <option value="national_id">National ID (CNI)</option>
                            <option value="passport">Passport</option>
                            <option value="driver_license">Driver&apos;s license</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <Label htmlFor={`pax-idnum-${index}`} className="text-xs">
                            ID number
                          </Label>
                          <Input
                            id={`pax-idnum-${index}`}
                            type="text"
                            placeholder="e.g. CM-123456"
                            className="h-10 rounded-lg text-sm"
                            {...register(`passengers.${index}.idDocNumber`)}
                          />
                        </div>

                        <div className="space-y-1">
                          <Label htmlFor={`pax-gender-${index}`} className="text-xs">
                            Gender
                          </Label>
                          <select
                            id={`pax-gender-${index}`}
                            {...register(`passengers.${index}.gender`)}
                            className="h-10 w-full rounded-lg border border-input-border bg-background px-2.5 text-sm text-foreground outline-none focus:border-primary-500"
                          >
                            <option value="">Unspecified</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <Label htmlFor={`pax-luggage-${index}`} className="text-xs">
                            Luggage bags
                          </Label>
                          <Input
                            id={`pax-luggage-${index}`}
                            type="number"
                            min={0}
                            max={5}
                            inputMode="numeric"
                            className="tabular-nums h-10 rounded-lg text-sm"
                            {...register(`passengers.${index}.luggageCount`, {
                              valueAsNumber: true,
                            })}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 space-y-1.5">
              <Label htmlFor="notes">Trip notes (optional)</Label>
              <Input
                id="notes"
                type="text"
                placeholder="Any special request for boarding"
                className="h-11 rounded-xl text-sm"
                {...register("notes")}
              />
            </div>
          </section>

          {/* 3. Payment Method with MoMo / Orange / Visa Images & Payer MoMo Number */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
                  {t("paymentTitle")}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Choose MTN MoMo, Orange Money, or Visa / Mastercard.
                </p>
              </div>
              <span className="rounded-full bg-primary-50 px-2.5 py-1 text-[11px] font-bold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300">
                Step 3 of 3
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-border p-1">
              <button
                type="button"
                onClick={() => setCheckoutMode("book")}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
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
                  "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                  checkoutMode === "reserve"
                    ? "bg-primary-500 text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t("modeHold")}
              </button>
            </div>

            <div
              className={cn(
                "mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3",
                checkoutMode === "reserve" && "pointer-events-none opacity-40"
              )}
            >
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
                      "relative flex min-h-[112px] flex-col items-start justify-between rounded-xl border-2 p-4 text-left transition-all",
                      active
                        ? "border-primary-500 bg-primary-50/70 shadow-xs dark:bg-primary-950/40"
                        : "border-border bg-background hover:border-primary-300"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 shadow-2xs ring-1 ring-neutral-200/80">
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
                          size={20}
                          weight="fill"
                          className="shrink-0 text-primary-600 dark:text-primary-400"
                        />
                      )}
                    </div>

                    <div className="mt-3">
                      <div className="text-sm font-bold text-foreground">
                        {opt.title}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {opt.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Dedicated MoMo / Orange Money Phone Number Input */}
            {isMobileMoney ? (
              <div className="mt-4 rounded-xl border border-primary-200/80 bg-primary-50/40 p-4 dark:border-primary-900/70 dark:bg-primary-950/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label
                    htmlFor="paymentPhone"
                    required
                    className="font-semibold text-foreground"
                  >
                    {paymentProvider === "orange_money"
                      ? "Orange Money phone number"
                      : "MTN MoMo phone number"}
                  </Label>
                  <button
                    type="button"
                    onClick={() => {
                      setValue("paymentPhone", getValues("contactPhone"));
                      setPaymentPhoneError(null);
                    }}
                    className="text-xs font-semibold text-primary-600 hover:underline dark:text-primary-400"
                  >
                    Use booking contact number
                  </button>
                </div>

                <div className="mt-2">
                  <CheckoutPhoneField
                    control={control}
                    name="paymentPhone"
                    id="paymentPhone"
                    error={Boolean(paymentPhoneError)}
                    helperText={
                      paymentPhoneError ||
                      `Approve the USSD push prompt sent to this ${
                        paymentProvider === "orange_money"
                          ? "Orange Money"
                          : "MTN MoMo"
                      } number to confirm your seats.`
                    }
                    onValueChange={() => setPaymentPhoneError(null)}
                  />
                </div>
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-4 text-xs text-muted-foreground">
                <CreditCard
                  size={20}
                  weight="duotone"
                  className="shrink-0 text-primary-500"
                />
                <span>
                  You will be redirected to our secure Visa &amp; Mastercard checkout
                  to complete payment for{" "}
                  <strong className="text-foreground">
                    {formatXAF(totalMinor, locale)}
                  </strong>
                  .
                </span>
              </div>
            )}
          </section>
        </div>

        {/* Right: Sticky Price Breakdown & Pay CTA */}
        <aside>
          <div className="sticky top-24 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="font-heading text-base font-bold text-foreground">
              {t("priceBreakdown")}
            </h2>

            {selectedTrip && (
              <div className="mt-3 rounded-xl bg-muted/60 p-3 text-xs">
                <div className="font-bold text-foreground">
                  {selectedTrip.originCity} → {selectedTrip.destinationCity}
                </div>
                <div className="mt-0.5 text-muted-foreground">
                  {selectedTrip.organizationName} ·{" "}
                  {formatDate(selectedTrip.departureAt, locale)} ·{" "}
                  {formatTime(selectedTrip.departureAt, locale)}
                </div>
                <div className="mt-1 font-semibold text-primary-600 dark:text-primary-400">
                  Seats: {seatsToUse.join(", ")} ({seatsToUse.length}{" "}
                  {seatsToUse.length === 1 ? "passenger" : "passengers"})
                </div>
                <ChosenStops trip={selectedTrip} compact />
              </div>
            )}

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("baseFare", { count: seatsToUse.length })}
                </span>
                <span className="tabular-nums font-semibold text-foreground">
                  {formatXAF(subtotalMinor, locale)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("serviceFee")}</span>
                <span className="tabular-nums font-semibold text-foreground">
                  {formatXAF(serviceFeeMinor, locale)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-3 text-base font-extrabold">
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
              className="mt-5 h-13 rounded-xl bg-primary-500 text-base font-bold text-white shadow-sm hover:bg-primary-600"
            >
              {!submitting && <Lock size={18} weight="bold" aria-hidden="true" />}
              <span>
                {submitting
                  ? t("processing")
                  : t("payNow", { amount: formatXAF(totalMinor, locale) })}
              </span>
            </Button>

            {/* Accepted Payment Logos */}
            <div className="mt-4 flex items-center justify-center gap-2.5 rounded-lg bg-muted/40 py-2">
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

            {/* Trust Cues */}
            <div className="mt-4 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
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
        <div className="pb-safe fixed inset-x-0 bottom-[64px] z-30 border-t border-border bg-card/95 px-4 pt-3 shadow-lg backdrop-blur-md md:bottom-0 lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-medium text-muted-foreground">
                {seatsToUse.length}{" "}
                {seatsToUse.length === 1 ? "seat" : "seats"} · incl. fee
              </div>
              <div className="tabular-nums font-heading text-lg font-extrabold text-foreground">
                {formatXAF(totalMinor, locale)}
              </div>
            </div>
            <Button
              type="submit"
              size="lg"
              loading={submitting}
              disabled={holdExpired || tripDeparted}
              className="h-12 rounded-xl bg-primary-500 px-6 text-sm font-bold text-white shadow-xs hover:bg-primary-600"
            >
              {!submitting && <Lock size={16} weight="bold" aria-hidden="true" />}
              <span>{submitting ? t("processing") : "Pay now"}</span>
            </Button>
          </div>
        </div>
      </form>
    </main>
  );
}
