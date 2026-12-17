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
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Lock } from "@phosphor-icons/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createOnlineBooking,
  lookupOnlineBooking,
} from "@/features/bookings/api/bookings.service";
import { getTripById } from "@/features/trips/api/trips.service";
import { getTripSeats } from "@/features/seats/api/seats.service";
import { getAccountPromocodes } from "@/lib/api/auth";
import { useBookingStore } from "@/store/booking";
import { useAuthStore } from "@/store/auth";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { BookingTripSummary } from "@/features/bookings/components/booking-trip-summary";
import { CheckoutPaymentSection } from "@/features/bookings/components/checkout-payment-section";
import {
  PaymentProgressDialog,
  resolvePaymentProgressPhase,
  type PaymentProgressPhase,
} from "@/features/bookings/components/payment-progress";
import {
  computeBookingFare,
  resolveQuotedFare,
} from "@/features/bookings/lib/fare";
import { useSeatQuote } from "@/features/pricing/hooks/use-pricing";
import { isReserveOnlyOrigin } from "@/features/trips/lib/origin-bookability";
import type { AccountBookingItem, TripTicketCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { HoldTimer } from "@/components/checkout/HoldTimer";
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
  const [paymentPhase, setPaymentPhase] =
    useState<PaymentProgressPhase>("idle");
  const [paymentFailureReason, setPaymentFailureReason] = useState<
    string | null
  >(null);
  const [paymentStatusPhone, setPaymentStatusPhone] = useState<string | null>(
    null
  );
  const [paymentInstructions, setPaymentInstructions] = useState<string | null>(
    null
  );
  const [paymentPhoneError, setPaymentPhoneError] = useState<string | null>(
    null
  );
  const [selectedPromoCode, setSelectedPromoCode] = useState<string>("");
  const navigateAfterSuccessRef = useRef(false);
  const latestResponse = useBookingStore((s) => s.latestBookingResponse);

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
    if (!holdExpiresAt) startHoldTimer();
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
  const {
    subtotalMinor,
    serviceFeeMinor,
    reservationFeeMinor,
    bookingFeeMinor,
    amountDueToBookMinor,
    amountDueToReserveMinor,
    appliedRules,
  } = resolveQuotedFare({
    quote: quoteQuery.data,
    fallback: fallbackFare,
  });

  const selectedPromo = accountPromos.find((p) => p.code === selectedPromoCode);
  const discountMinor = selectedPromo?.discountMinor ?? 0;
  const tripDeparted = Boolean(
    selectedTrip && hasDeparted(selectedTrip.departureAt)
  );
  const reserveOnly = isReserveOnlyOrigin(
    seatMapData?.originStation ?? {
      operatingStatus: selectedTrip?.originOperatingStatus,
      connectivity: selectedTrip?.originConnectivity,
    }
  );
  const isMobileMoney = paymentMethod === "mobile_money";
  const isCard = paymentMethod === "card";
  const payableMinor = reserveOnly
    ? Math.max(0, amountDueToReserveMinor)
    : Math.max(0, amountDueToBookMinor - discountMinor);
  /** Book: match Pay CTA. Reserve: fare (+ booking fee if any) due later. */
  const summaryTotalMinor = reserveOnly
    ? Math.max(0, amountDueToBookMinor - discountMinor)
    : payableMinor;

  const paymentLookupContact =
    latestResponse?.booking?.customer?.phone ||
    latestResponse?.booking?.customer?.email ||
    paymentStatusPhone ||
    undefined;
  const shouldPollPayment =
    paymentPhase === "awaiting" || paymentPhase === "paid";

  const { data: polledBooking } = useQuery({
    queryKey: [
      "checkout-payment-status",
      latestResponse?.booking?.reference,
      paymentLookupContact,
    ],
    queryFn: () =>
      lookupOnlineBooking(
        latestResponse!.booking.reference,
        paymentLookupContact
      ),
    enabled: Boolean(
      shouldPollPayment && latestResponse?.booking?.reference
    ),
    refetchInterval: shouldPollPayment ? 3000 : false,
    retry: false,
  });

  useEffect(() => {
    if (!polledBooking || !latestResponse?.booking) return;

    const polledPayment = polledBooking.payments?.[0] ?? null;
    const statusChanged =
      polledBooking.status !== latestResponse.booking.status;
    const paymentChanged =
      polledPayment &&
      polledPayment.status !== latestResponse.payment?.status;

    if (statusChanged || paymentChanged) {
      setLatestBookingResponse({
        booking: polledBooking,
        payment: polledPayment
          ? {
              id: polledPayment.id,
              status: polledPayment.status,
              method: polledPayment.method,
              amountMinor: polledPayment.amountMinor,
              currency: polledPayment.currency,
              provider: polledPayment.provider,
              providerReference: polledPayment.providerReference,
              failureReason: polledPayment.failureReason ?? null,
            }
          : latestResponse.payment ?? null,
        checkoutUrl: latestResponse.checkoutUrl ?? null,
        instructions:
          polledBooking.status === "confirmed"
            ? null
            : latestResponse.instructions ?? null,
      });
    }

    const nextPhase = resolvePaymentProgressPhase({
      bookingStatus: polledBooking.status,
      paymentStatus: polledPayment?.status ?? latestResponse.payment?.status,
      reservationActive: Boolean(polledBooking.reservationActive),
      reserveMode: reserveOnly,
    });

    if (nextPhase === "failed") {
      setPaymentPhase("failed");
      setPaymentFailureReason(
        polledPayment?.failureReason ||
          "Payment failed. No reservation was created."
      );
      return;
    }

    if (nextPhase === "complete" || nextPhase === "paid") {
      setPaymentPhase(nextPhase);
    }
  }, [polledBooking, latestResponse, reserveOnly, setLatestBookingResponse]);

  const goToSuccessDestination = useCallback(() => {
    if (!selectedTrip) return;
    const reservationActive = Boolean(
      (latestResponse?.booking as { reservationActive?: boolean } | undefined)
        ?.reservationActive
    );
    startTicketTransition(() => {
      router.push(
        reserveOnly && reservationActive
          ? `/${locale}/account`
          : `/${locale}/booking/${selectedTrip.id}/ticket`
      );
    });
  }, [
    selectedTrip,
    latestResponse,
    reserveOnly,
    locale,
    router,
    startTicketTransition,
  ]);

  useEffect(() => {
    if (paymentPhase !== "complete") {
      navigateAfterSuccessRef.current = false;
      return;
    }
    if (navigateAfterSuccessRef.current) return;
    navigateAfterSuccessRef.current = true;
    const timer = window.setTimeout(() => {
      goToSuccessDestination();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [paymentPhase, goToSuccessDestination]);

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

    if (reserveOnly && !authUser?.id) {
      toast.error("Sign in to reserve seats. Your hold starts after the reservation fee is paid.");
      router.push(`/${locale}/account`);
      return;
    }

    if (reserveOnly && payableMinor <= 0) {
      toast.error(t("zeroReservationFee"));
      return;
    }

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

    setSubmitting(true);
    setPaymentFailureReason(null);
    setPaymentInstructions(null);
    setPaymentPhase("creating");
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
      setPaymentStatusPhone(paymentPhone ?? null);

      const payment = {
        method: paymentMethod,
        provider: paymentProvider,
        phoneNumber: paymentPhone,
        email: customer.email || undefined,
        customerName: `${customer.firstName} ${customer.lastName}`.trim(),
        ...(cardPayload ? { card: cardPayload } : {}),
        returnUrl,
      };

      setPaymentPhase("initializing");
      const response = await createOnlineBooking({
        tripId: selectedTrip.id,
        organizationId: selectedTrip.organizationId,
        channel: "online",
        customer,
        passengers: passengersPayload,
        payment,
        mode: reserveOnly ? "reserve" : "book",
        idempotencyKey: idempotencyKey ?? generateIdempotencyKey(),
        softHoldHolderId:
          softHoldHolderId ?? ensureSoftHoldHolderId(),
        notes: bookingNotes?.trim() || undefined,
        ...(selectedPromoCode ? { promoCode: selectedPromoCode } : {}),
      });

      if (!response.payment && !response.checkoutUrl) {
        setPaymentPhase("failed");
        setPaymentFailureReason(
          response.instructions ||
            "Payment could not be started. Please try again."
        );
        return;
      }

      setLatestBookingResponse(response);
      setPaymentInstructions(response.instructions ?? null);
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
        setPaymentPhase("awaiting");
        window.location.assign(response.checkoutUrl);
        return;
      }

      const paymentStatus = response.payment?.status;
      const reservationActive = Boolean(
        (response.booking as { reservationActive?: boolean }).reservationActive
      );
      const bookingConfirmed = response.booking.status === "confirmed";

      if (paymentStatus === "failed") {
        const reason =
          response.payment?.failureReason ||
          response.instructions ||
          "Payment failed. No reservation was created.";
        setPaymentPhase("failed");
        setPaymentFailureReason(reason);
        return;
      }

      if (paymentStatus === "pending") {
        setPaymentPhase("awaiting");
        return;
      }

      if (reserveOnly && reservationActive) {
        setPaymentPhase("complete");
        return;
      }

      if (!reserveOnly && bookingConfirmed) {
        setPaymentPhase("complete");
        return;
      }

      if (!reserveOnly && paymentStatus === "paid") {
        setPaymentPhase("paid");
        return;
      }

      setPaymentPhase("awaiting");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Payment could not be completed. Please try again.";
      setPaymentPhase("failed");
      setPaymentFailureReason(message);
    } finally {
      setSubmitting(false);
    }
  };

  const dismissPaymentDialog = useCallback(() => {
    setPaymentPhase("idle");
    setPaymentFailureReason(null);
    setPaymentInstructions(null);
  }, []);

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
        <h1 className="font-heading text-lg font-medium text-black sm:text-xl">
          Checkout
        </h1>
        <p className="mt-0.5 max-w-xl text-sm font-normal text-neutral-600">
          {reserveOnly ? t("checkoutSubtitleReserve") : t("checkoutSubtitlePay")}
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

            <CheckoutPaymentSection
              control={control}
              setValue={setValue}
              paymentMethod={paymentMethod}
              paymentProvider={paymentProvider}
              paymentOptions={paymentOptions}
              onSelect={setPaymentSelection}
              paymentPhoneError={paymentPhoneError}
              onClearPhoneError={() => setPaymentPhoneError(null)}
              contactPhone={customer?.phone}
              payableMinor={payableMinor}
              locale={locale}
              reserveMode={reserveOnly}
              reservationHoldHours={24}
            />
          </div>

          <aside>
            {selectedTrip ? (
              <BookingTripSummary
                trip={selectedTrip}
                seats={seatsToUse}
                subtotalMinor={subtotalMinor}
                serviceFeeMinor={serviceFeeMinor}
                totalMinor={summaryTotalMinor}
                discountMinor={discountMinor}
                promoCode={selectedPromoCode || null}
                appliedRules={appliedRules}
                passengers={passengersDraft}
                editPassengersHref={passengersHref}
                reservationFeeMinor={reserveOnly ? reservationFeeMinor : 0}
                bookingFeeMinor={reserveOnly ? 0 : bookingFeeMinor}
                reserveMode={reserveOnly}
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
                      {!submitting && (
                        <Lock size={18} weight="bold" aria-hidden="true" />
                      )}
                      <span>
                        {submitting
                          ? reserveOnly
                            ? t("processingHold")
                            : t("processing")
                          : reserveOnly
                            ? t("payReservationNow", {
                                amount: formatXAF(payableMinor, locale),
                              })
                            : t("payNow", {
                                amount: formatXAF(payableMinor, locale),
                              })}
                      </span>
                    </Button>
                    {reserveOnly ? (
                      <p className="border-t border-border pt-4 text-xs font-normal text-neutral-600">
                        {t("trustReserve")}
                      </p>
                    ) : null}
                  </>
                }
              />
            ) : null}
          </aside>

          <div className="pb-safe fixed inset-x-0 bottom-[64px] z-30 border-t border-border bg-background/95 px-4 pt-3 backdrop-blur-md md:bottom-0 lg:hidden">
            <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  {reserveOnly
                    ? t("dueNowReserve")
                    : `${seatsToUse.length} ${
                        seatsToUse.length === 1 ? "seat" : "seats"
                      }`}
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
                {!submitting && (
                  <Lock size={16} weight="bold" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? reserveOnly
                      ? t("processingHold")
                      : t("processing")
                    : reserveOnly
                      ? t("payReservationNow", {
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

      <PaymentProgressDialog
        phase={paymentPhase}
        reserveMode={reserveOnly}
        failureReason={paymentFailureReason}
        paymentPhone={paymentStatusPhone}
        instructions={paymentInstructions}
        onDismiss={dismissPaymentDialog}
        onRetry={dismissPaymentDialog}
        onSearchAgain={() => router.push(`/${locale}/search`)}
      />
    </main>
  );
}
