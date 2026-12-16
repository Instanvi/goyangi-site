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
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  CreditCard,
  Headset,
  Lock,
  QrCode,
  ShieldCheck,
} from "@phosphor-icons/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createOnlineBooking } from "@/features/bookings/api/bookings.service";
import { getTripById } from "@/features/trips/api/trips.service";
import { getTripSeats } from "@/features/seats/api/seats.service";
import { getAccountPromocodes } from "@/lib/api/auth";
import { useBookingStore } from "@/store/booking";
import { useAuthStore } from "@/store/auth";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { BookingTripSummary } from "@/features/bookings/components/booking-trip-summary";
import {
  computeBookingFare,
  resolveQuotedFare,
} from "@/features/bookings/lib/fare";
import { useSeatQuote } from "@/features/pricing/hooks/use-pricing";
import { isReserveOnlyOrigin } from "@/features/trips/lib/origin-bookability";
import type { AccountBookingItem, TripTicketCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { CheckoutPhoneField } from "@/components/checkout/CheckoutPhoneField";
import { HoldTimer } from "@/components/checkout/HoldTimer";
import { Input } from "@/components/ui/input";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import type {
  IdDocType,
  PaymentMethod,
  PaymentProvider,
  PassengerGender,
} from "@/lib/types";
import {
  cn,
  formatXAF,
  generateIdempotencyKey,
  hasDeparted,
  isValidCameroonPhone,
  normalizePhone,
  routeStopId,
} from "@/lib/utils";

const paymentSchema = z.object({
  paymentPhone: z.string().optional(),
  cardNumber: z.string().optional(),
  cardExpiryMonth: z.string().optional(),
  cardExpiryYear: z.string().optional(),
  cardCvv: z.string().optional(),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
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
  const queryClient = useQueryClient();
  const [, startTicketTransition] = useTransition();

  const {
    selectedTrip,
    selectedSeats,
    passengerCount,
    boardingStopId,
    alightingStopId,
    segmentPriceMinor,
    holdExpiresAt,
    softHoldHolderId,
    idempotencyKey,
    customer,
    passengersDraft,
    bookingNotes,
    paymentMethod,
    paymentProvider,
    restoreSelectedTrip,
    setPaymentSelection,
    setLatestBookingResponse,
    ensureSoftHoldHolderId,
    startHoldTimer,
  } = useBookingStore();

  const seatsToUse = selectedSeats;
  const hydrated = useBookingStoreHydrated();
  const authUser = useAuthStore((s) => s.user);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const [holdExpired, setHoldExpired] = useState(false);
  const holdStartedRef = useRef(false);
  const tripFetchRef = useRef<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [paymentPhoneError, setPaymentPhoneError] = useState<string | null>(
    null
  );
  const [selectedPromoCode, setSelectedPromoCode] = useState<string>("");

  const { data: seatMapData } = useQuery({
    queryKey: ["trip-seats-checkout", tripId],
    queryFn: () => getTripSeats(tripId),
    enabled: Boolean(tripId),
    staleTime: 60_000,
  });

  const { data: accountPromos = [] } = useQuery({
    queryKey: ["account-promocodes", authUser?.id],
    queryFn: getAccountPromocodes,
    enabled: Boolean(authUser?.id),
    staleTime: 60_000,
  });

  const ticketCategories: TripTicketCategory[] = useMemo(() => {
    const rows = seatMapData?.ticketCategories ?? [];
    return [...rows].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.priceMinor - b.priceMinor
    );
  }, [seatMapData?.ticketCategories]);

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
    toast.error("Select your seats to continue checkout.");
    router.replace(
      `/${locale}/booking/${tripId}/seats?pax=${Math.max(1, passengerCount)}`
    );
  }, [hydrated, selectedSeats.length, passengerCount, tripId, locale, router]);

  useEffect(() => {
    if (!hydrated) return;
    if (selectedSeats.length === 0) return;
    const seatsMatch =
      passengersDraft.length === selectedSeats.length &&
      passengersDraft.every((p, i) => p.seatNumber === selectedSeats[i]);
    const hasNames = passengersDraft.every(
      (p) => p.firstName.trim().length >= 2 && p.lastName.trim().length >= 2
    );
    if (seatsMatch && hasNames && customer?.firstName) return;
    toast.message("Add passenger details before paying.");
    router.replace(`/${locale}/booking/${tripId}/passengers`);
  }, [
    hydrated,
    selectedSeats,
    passengersDraft,
    customer?.firstName,
    tripId,
    locale,
    router,
  ]);

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      paymentPhone: customer?.phone ?? "",
      cardNumber: "",
      cardExpiryMonth: "",
      cardExpiryYear: "",
      cardCvv: "",
    },
  });

  const { control, handleSubmit, setValue, getValues } = form;

  useEffect(() => {
    if (customer?.phone && !getValues("paymentPhone")) {
      setValue("paymentPhone", customer.phone);
    }
  }, [customer?.phone, getValues, setValue]);

  const unitPriceMinor = segmentPriceMinor ?? selectedTrip?.priceMinor ?? 5000;
  const fallbackFare = computeBookingFare({
    passengers: passengersDraft,
    ticketCategories,
    unitPriceMinor,
    seatCount: seatsToUse.length || passengersDraft.length,
  });

  const quoteSeatsInput = useMemo(() => {
    if (!tripId || passengersDraft.length === 0) return null;
    const board = routeStopId(boardingStopId);
    const alight = routeStopId(alightingStopId);
    return {
      tripId,
      channel: "online" as const,
      seats: passengersDraft.map((p) => ({
        seatNumber: p.seatNumber,
        ticketCategoryId: p.ticketCategoryId || undefined,
        boardingStopId: board || undefined,
        alightingStopId: alight || undefined,
      })),
    };
  }, [tripId, passengersDraft, boardingStopId, alightingStopId]);

  const quoteQuery = useSeatQuote(quoteSeatsInput);
  const { subtotalMinor, serviceFeeMinor, totalMinor, appliedRules } =
    resolveQuotedFare({
      quote: quoteQuery.data,
      fallback: fallbackFare,
    });

  const selectedPromo = accountPromos.find((p) => p.code === selectedPromoCode);
  const discountMinor = selectedPromo?.discountMinor ?? 0;
  const payableMinor = Math.max(0, totalMinor - discountMinor);

  const isMobileMoney = paymentMethod === "mobile_money";
  const isCard = paymentMethod === "card";
  const tripDeparted = Boolean(
    selectedTrip && hasDeparted(selectedTrip.departureAt)
  );
  const reserveOnly = isReserveOnlyOrigin(
    seatMapData?.originStation ?? {
      operatingStatus: selectedTrip?.originOperatingStatus,
      connectivity: selectedTrip?.originConnectivity,
    }
  );

  const onSubmit = async (data: PaymentFormValues) => {
    if (!selectedTrip || !customer || holdExpired || tripDeparted) {
      if (tripDeparted) toast.error(t("tripDeparted"));
      return;
    }
    if (passengersDraft.length === 0 || selectedSeats.length === 0) {
      toast.error("Select your seats and passengers to continue.");
      router.replace(
        `/${locale}/booking/${tripId}/seats?pax=${Math.max(1, passengerCount)}`
      );
      return;
    }

    setPaymentPhoneError(null);

    let cardPayload:
      | {
          number: string;
          expiry_month: string;
          expiry_year: string;
          cvv: string;
        }
      | undefined;

    if (!reserveOnly) {
      if (isMobileMoney) {
        const payerPhone = (data.paymentPhone || "").trim();
        if (!isValidCameroonPhone(payerPhone)) {
          const message = `Enter a valid ${
            paymentProvider === "orange_money" ? "Orange Money" : "MTN MoMo"
          } number (+237 6XX XXX XXX)`;
          setPaymentPhoneError(message);
          toast.error(message);
          document
            .getElementById("paymentPhone")
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
      }

      if (isCard) {
        const number = digitsOnly(data.cardNumber ?? "");
        const expiry_month = digitsOnly(data.cardExpiryMonth ?? "").padStart(
          2,
          "0"
        );
        const expiry_year = digitsOnly(data.cardExpiryYear ?? "");
        const cvv = digitsOnly(data.cardCvv ?? "");
        if (
          number.length < 13 ||
          expiry_month.length !== 2 ||
          expiry_year.length < 2 ||
          cvv.length < 3
        ) {
          toast.error("Enter a valid card number, expiry, and CVV.");
          return;
        }
        cardPayload = { number, expiry_month, expiry_year, cvv };
      }
    }

    setSubmitting(true);
    try {
      const passengersPayload = passengersDraft.map((p) => ({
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

      // MoMo must use the payer field only — never silently substitute contact.
      const paymentPhone = isMobileMoney
        ? normalizePhone((data.paymentPhone || "").trim())
        : undefined;

      const payment = reserveOnly
        ? undefined
        : {
            method: paymentMethod,
            provider: paymentProvider,
            phoneNumber: paymentPhone,
            email: customer.email || undefined,
            customerName: `${customer.firstName} ${customer.lastName}`.trim(),
            ...(cardPayload ? { card: cardPayload } : {}),
            returnUrl,
          };

      const response = await createOnlineBooking({
        tripId: selectedTrip.id,
        organizationId: selectedTrip.organizationId,
        channel: "online",
        customer,
        passengers: passengersPayload,
        ...(payment ? { payment } : {}),
        mode: reserveOnly ? "reserve" : "book",
        holdMinutes: 15,
        idempotencyKey: idempotencyKey ?? generateIdempotencyKey(),
        softHoldHolderId:
          softHoldHolderId ?? ensureSoftHoldHolderId(),
        notes: bookingNotes?.trim() || undefined,
        ...(selectedPromoCode ? { promoCode: selectedPromoCode } : {}),
      });

      if (!reserveOnly && !response.payment && !response.checkoutUrl) {
        toast.error(
          response.instructions ||
            "Payment could not be started. Please try again."
        );
        return;
      }

      setLatestBookingResponse(response);
      if (authUser?.id) {
        const accountBooking: AccountBookingItem = {
          id: response.booking.id,
          reference: response.booking.reference,
          status: response.booking.status,
          channel: response.booking.channel,
          totalMinor: response.booking.totalMinor,
          currency: response.booking.currency,
          createdAt: response.booking.createdAt,
        };
        queryClient.setQueryData<AccountBookingItem[]>(
          ["account-bookings", authUser.id],
          (prev) => {
            if (!prev) return [accountBooking];
            return [
              accountBooking,
              ...prev.filter((b) => b.id !== accountBooking.id),
            ];
          }
        );
      }
      if (response.checkoutUrl) {
        window.location.assign(response.checkoutUrl);
        return;
      }
      toast.success(
        response.instructions ||
          (reserveOnly
            ? t("reserveSuccess")
            : "Booking created! Check your ticket status.")
      );
      startTicketTransition(() => {
        router.push(`/${locale}/booking/${selectedTrip.id}/ticket`);
      });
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

  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    void handleSubmit(onSubmit)(event);
  };

  if (hydrated && seatsToUse.length === 0) {
    return (
      <main className="mx-auto flex min-h-[40vh] w-full max-w-xl flex-col items-center justify-center gap-3 px-4 py-16 text-center">
        <p className="text-sm text-muted-foreground">
          No seats selected. Returning to the seat map…
        </p>
        <Button asChild variant="outline" size="sm">
          <Link
            href={`/${locale}/booking/${tripId}/seats?pax=${passengerCount}`}
          >
            Choose seats
          </Link>
        </Button>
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
      key: "flutterwave",
      method: "card",
      provider: "flutterwave",
      title: t("card"),
      desc: t("cardDesc"),
      logos: [
        { src: "/images/payments/visa.png", alt: "Visa" },
        { src: "/images/payments/card.png", alt: "Mastercard / Debit Card" },
      ],
    },
  ];

  const passengersHref = `/${locale}/booking/${tripId}/passengers`;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:pb-20 lg:px-8">
      <div className="mb-4">
        <Link
          href={passengersHref}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} weight="bold" />
          Back to passengers
        </Link>
      </div>

      <BookingStepper
        currentStep={4}
        tripId={tripId}
        canReachSeats
        canReachPassengers={seatsToUse.length > 0}
        canReachCheckout={
          passengersDraft.length > 0 && Boolean(customer?.firstName)
        }
      />

      <div className="mb-6 mt-2">
        <h1 className="font-heading text-lg font-semibold text-foreground sm:text-xl">
          Checkout
        </h1>
        <p className="mt-0.5 max-w-xl text-sm text-muted-foreground">
          {reserveOnly ? t("checkoutSubtitleReserve") : t("checkoutSubtitlePay")}
        </p>
      </div>

      {reserveOnly ? (
        <div
          role="status"
          className="mb-6 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {t("reserveOnlyNotice")}
        </div>
      ) : null}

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
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading text-base font-semibold text-foreground sm:text-lg">
                    Travelers
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {customer
                      ? `Contact: ${customer.firstName} ${customer.lastName}${
                          customer.phone ? ` · ${customer.phone}` : ""
                        }`
                      : "Contact details from the previous step."}
                  </p>
                </div>
                <Link
                  href={passengersHref}
                  className="shrink-0 text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
                >
                  Edit
                </Link>
              </div>
              <ul className="divide-y divide-border rounded-md border border-border">
                {passengersDraft.map((p) => (
                  <li
                    key={p.seatNumber}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <span className="font-medium text-foreground">
                      {p.firstName} {p.lastName}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      Seat {p.seatNumber}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-3 border-b border-border pb-10">
              <div>
                <h2 className="font-heading text-base font-semibold text-foreground sm:text-lg">
                  {t("promoTitle")}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("promoHint")}
                </p>
              </div>
              {authUser?.id ? (
                accountPromos.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <label className="flex cursor-pointer items-center gap-3 rounded-md border border-border px-3 py-2.5 text-sm">
                      <input
                        type="radio"
                        name="promoCode"
                        checked={!selectedPromoCode}
                        onChange={() => setSelectedPromoCode("")}
                        className="accent-primary-500"
                      />
                      <span>{t("promoNone")}</span>
                    </label>
                    {accountPromos.map((p) => (
                      <label
                        key={p.assignmentId}
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors",
                          selectedPromoCode === p.code
                            ? "border-primary-500 bg-primary-500/5"
                            : "border-border"
                        )}
                      >
                        <span className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="promoCode"
                            checked={selectedPromoCode === p.code}
                            onChange={() => setSelectedPromoCode(p.code)}
                            className="accent-primary-500"
                          />
                          <span>
                            <span className="font-medium tracking-wide">
                              {p.code}
                            </span>
                            {p.label ? (
                              <span className="ml-2 text-muted-foreground">
                                {p.label}
                              </span>
                            ) : null}
                          </span>
                        </span>
                        <span className="tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                          −{formatXAF(p.discountMinor, locale)}
                        </span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {t("promoNone")}
                  </p>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  className="text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
                >
                  {t("promoSignIn")}
                </button>
              )}
            </section>

            <section className="space-y-5">
              <div>
                <h2 className="font-heading text-base font-semibold text-foreground sm:text-xl">
                  {reserveOnly ? t("modeHold") : t("paymentTitle")}
                </h2>
              </div>

              {reserveOnly ? (
                <p className="text-sm text-muted-foreground">
                  {t("reserveOnlyNotice")}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">{t("payToConfirm")}</p>
              )}

              {!reserveOnly ? (
              <div className="flex flex-wrap items-center gap-4">
                {paymentOptions.map((opt) => {
                  const active =
                    paymentMethod === opt.method &&
                    paymentProvider === opt.provider;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setPaymentSelection(opt.method, opt.provider);
                        setPaymentPhoneError(null);
                      }}
                      aria-pressed={active}
                      aria-label={opt.title}
                      className={cn(
                        "flex items-center gap-2 rounded-sm p-1 transition-opacity",
                        active
                          ? "opacity-100"
                          : "opacity-45 hover:opacity-80"
                      )}
                    >
                      {opt.logos.map((logo) => (
                        <Image
                          key={logo.src}
                          src={logo.src}
                          alt={logo.alt}
                          width={64}
                          height={28}
                          className="h-7 w-auto object-contain"
                        />
                      ))}
                    </button>
                  );
                })}
              </div>
              ) : null}

              {!reserveOnly &&
                (isMobileMoney ? (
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
                                  setValue(
                                    "paymentPhone",
                                    customer?.phone ?? ""
                                  );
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
                  ) : isCard ? (
                    <div className="space-y-3 rounded-md border border-border bg-muted/20 p-4">
                      <div className="flex items-start gap-3 text-sm text-neutral-600 dark:text-neutral-400">
                        <CreditCard
                          size={20}
                          weight="duotone"
                          className="mt-0.5 shrink-0 text-primary-500"
                        />
                        <span>
                          Enter your Visa or Mastercard details. You may be
                          redirected to complete 3-D Secure for{" "}
                          <span className="font-medium text-foreground">
                            {formatXAF(payableMinor, locale)}
                          </span>
                          .
                        </span>
                      </div>
                      <FormField
                        control={control}
                        name="cardNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel required>Card number</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                inputMode="numeric"
                                autoComplete="cc-number"
                                placeholder="5531 8866 5214 2950"
                                className="rounded-md"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <FormField
                          control={control}
                          name="cardExpiryMonth"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel required>MM</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  inputMode="numeric"
                                  autoComplete="cc-exp-month"
                                  placeholder="09"
                                  maxLength={2}
                                  className="rounded-md"
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={control}
                          name="cardExpiryYear"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel required>YY</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  inputMode="numeric"
                                  autoComplete="cc-exp-year"
                                  placeholder="32"
                                  maxLength={4}
                                  className="rounded-md"
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={control}
                          name="cardCvv"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel required>CVV</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  inputMode="numeric"
                                  autoComplete="cc-csc"
                                  placeholder="564"
                                  maxLength={4}
                                  className="rounded-md"
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  ) : null)}
            </section>
          </div>

          <aside>
            {selectedTrip ? (
              <BookingTripSummary
                trip={selectedTrip}
                seats={seatsToUse}
                subtotalMinor={subtotalMinor}
                serviceFeeMinor={serviceFeeMinor}
                totalMinor={payableMinor}
                discountMinor={discountMinor}
                promoCode={selectedPromoCode || null}
                appliedRules={appliedRules}
                passengers={passengersDraft}
                editPassengersHref={passengersHref}
                cta={
                  <>
                    <Button
                      type="submit"
                      size="lg"
                      fullWidth
                      loading={submitting}
                      disabled={holdExpired || tripDeparted}
                      className="h-12 rounded-md bg-primary-500 text-base font-medium text-white hover:bg-primary-600"
                    >
                      {!submitting && !reserveOnly && (
                        <Lock size={18} weight="bold" aria-hidden="true" />
                      )}
                      <span>
                        {submitting
                          ? reserveOnly
                            ? t("processingHold")
                            : t("processing")
                          : reserveOnly
                            ? t("holdNow", {
                                amount: formatXAF(payableMinor, locale),
                              })
                            : t("payNow", {
                                amount: formatXAF(payableMinor, locale),
                              })}
                      </span>
                    </Button>
                    {!reserveOnly ? (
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
                    ) : null}
                    <div className="space-y-2.5 border-t border-border pt-5 text-xs text-neutral-600 dark:text-neutral-400">
                      {reserveOnly ? (
                        <div className="flex items-center gap-2">
                          <ShieldCheck size={16} className="text-amber-600" />
                          <span>{t("trustReserve")}</span>
                        </div>
                      ) : (
                        <>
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
                        </>
                      )}
                    </div>
                  </>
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
                  {formatXAF(payableMinor, locale)}
                </div>
              </div>
              <Button
                type="submit"
                size="lg"
                loading={submitting}
                disabled={holdExpired || tripDeparted}
                className="h-12 rounded-md bg-primary-500 px-6 text-sm font-medium text-white hover:bg-primary-600"
              >
                {!submitting && !reserveOnly && (
                  <Lock size={16} weight="bold" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? reserveOnly
                      ? t("processingHold")
                      : t("processing")
                    : reserveOnly
                      ? t("holdNow", {
                          amount: formatXAF(payableMinor, locale),
                        })
                      : t("payNow", {
                          amount: formatXAF(payableMinor, locale),
                        })}
                </span>
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </main>
  );
}
