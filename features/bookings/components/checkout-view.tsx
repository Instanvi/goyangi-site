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
import { toast } from "sonner";
import { ArrowLeft, Lock } from "@phosphor-icons/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelOnlineBooking,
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
import {
  buildPaymentOptions,
  checkoutPaymentSchema,
  validatePaymentInput,
  type CheckoutPaymentValues,
} from "@/features/bookings/lib/payment-options";
import { PAYMENT_POLL_MS } from "@/features/bookings/constants";
import { useSeatQuote } from "@/features/pricing/hooks/use-pricing";
import {
  getSaleOptions,
  resolveSaleMode,
} from "@/features/trips/lib/origin-bookability";
import type { AccountBookingItem } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { HoldTimer } from "@/components/checkout/HoldTimer";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import type {
  IdDocType,
  PassengerGender,
} from "@/lib/types";
import {
  cn,
  formatXAF,
  generateIdempotencyKey,
  hasDeparted,
  normalizePhone,
  routeStopId,
} from "@/lib/utils";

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
    checkoutMode,
    setCheckoutMode,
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
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [paymentPhase, setPaymentPhase] =
    useState<PaymentProgressPhase>("idle");
  const [paymentFailureReason, setPaymentFailureReason] = useState<
    string | null
  >(null);
  const [paymentStatusPhone, setPaymentStatusPhone] = useState<string | null>(
    null
  );
  const [promoOpen, setPromoOpen] = useState(false);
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
    toast.message(t("addPassengersFirst"));
    router.replace(`/${locale}/booking/${tripId}/passengers`);
  }, [
    hydrated,
    selectedSeats,
    passengersDraft,
    customer?.firstName,
    tripId,
    locale,
    router,
    t,
  ]);

  const form = useForm<CheckoutPaymentValues>({
    resolver: zodResolver(checkoutPaymentSchema),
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
    // Whole-route prices are wrong for a partial ride; the quote has the real ones.
    ticketCategories: [],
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
    reservationFeeIsDefaultPercent,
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
  const saleOptions = getSaleOptions({
    origin: seatMapData?.originStation ?? {
      operatingStatus: selectedTrip?.originOperatingStatus,
      connectivity: selectedTrip?.originConnectivity,
    },
    departureAt: selectedTrip?.tripDepartureAt ?? selectedTrip?.departureAt,
    allowReservations: selectedTrip?.allowOnlineReservations,
  });
  const reserveMode = resolveSaleMode(checkoutMode, saleOptions) === "reserve";
  const saleBlockMessage = reserveMode
    ? saleOptions.canReserve
      ? null
      : saleOptions.canBook
        ? t("reserveClosedBookNow")
        : t("reserveBlockedUnder24h")
    : saleOptions.canBook
      ? null
      : saleOptions.bookBlock === "offline_same_day"
        ? t("offlineSameDay")
        : t("stationClosed");
  const paymentOptions = useMemo(() => buildPaymentOptions(t), [t]);
  const isMobileMoney = paymentMethod === "mobile_money";
  const payableMinor = reserveMode
    ? Math.max(0, amountDueToReserveMinor)
    : Math.max(0, amountDueToBookMinor - discountMinor);
  /** Book: match Pay CTA. Reserve: fare (+ booking fee if any) due later. */
  const summaryTotalMinor = reserveMode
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
    refetchInterval: shouldPollPayment ? PAYMENT_POLL_MS : false,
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
  }, [polledBooking, latestResponse, setLatestBookingResponse]);

  const [phaseSyncedFrom, setPhaseSyncedFrom] = useState<{
    polledBooking: typeof polledBooking;
    latestResponse: typeof latestResponse;
    reserveMode: boolean;
    t: typeof t;
  } | null>(null);
  if (
    phaseSyncedFrom === null ||
    phaseSyncedFrom.polledBooking !== polledBooking ||
    phaseSyncedFrom.latestResponse !== latestResponse ||
    phaseSyncedFrom.reserveMode !== reserveMode ||
    phaseSyncedFrom.t !== t
  ) {
    setPhaseSyncedFrom({ polledBooking, latestResponse, reserveMode, t });
    if (polledBooking && latestResponse?.booking) {
      const polledPayment = polledBooking.payments?.[0] ?? null;
      const polledKind = polledBooking.kind ?? latestResponse.booking.kind;
      const isPolledReservation = polledKind
        ? polledKind === "reservation"
        : reserveMode;
      const nextPhase = resolvePaymentProgressPhase({
        bookingStatus: polledBooking.status,
        paymentStatus: polledPayment?.status ?? latestResponse.payment?.status,
        reservationActive: Boolean(polledBooking.reservationActive),
        reserveMode: isPolledReservation,
      });

      if (nextPhase === "failed") {
        setPaymentPhase("failed");
        setPaymentFailureReason(
          polledPayment?.failureReason ||
            (isPolledReservation
              ? t("progressReserveFailedDetail")
              : t("progressBookingFailedDetail"))
        );
      } else if (nextPhase === "complete" || nextPhase === "paid") {
        setPaymentPhase(nextPhase);
      }
    }
  }

  const goToSuccessDestination = useCallback(() => {
    if (!selectedTrip) return;
    const reservationActive = Boolean(
      (latestResponse?.booking as { reservationActive?: boolean } | undefined)
        ?.reservationActive
    );
    startTicketTransition(() => {
      router.push(
        reserveMode && reservationActive
          ? `/${locale}/account`
          : `/${locale}/booking/${selectedTrip.id}/ticket`
      );
    });
  }, [
    selectedTrip,
    latestResponse,
    reserveMode,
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

  const onSubmit = async (data: CheckoutPaymentValues) => {
    if (submittingRef.current) return;
    if (!selectedTrip || !customer || holdExpired || tripDeparted || saleBlockMessage) {
      if (tripDeparted) toast.error(t("tripDeparted"));
      if (saleBlockMessage) toast.error(saleBlockMessage);
      return;
    }
    if (passengersDraft.length === 0 || selectedSeats.length === 0) {
      toast.error(t("selectSeatsFirst"));
      router.replace(
        `/${locale}/booking/${tripId}/seats?pax=${Math.max(1, passengerCount)}`
      );
      return;
    }

    setPaymentPhoneError(null);

    if (reserveMode && !authUser?.id) {
      toast.error(t("signInToReserve"));
      router.push(`/${locale}/account`);
      return;
    }

    const needsPayment = !(reserveMode && payableMinor <= 0);
    let cardPayload:
      | { number: string; expiry_month: string; expiry_year: string; cvv: string }
      | undefined;
    if (needsPayment) {
      const check = validatePaymentInput({
        values: data,
        paymentMethod,
        paymentProvider,
        t: (key, values) => t(key as "errorCard", values),
      });
      if (!check.ok) {
        if (check.field === "phone") {
          setPaymentPhoneError(check.message);
          document
            .getElementById("paymentPhone")
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        toast.error(check.message);
        return;
      }
      cardPayload = check.cardPayload;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setPaymentFailureReason(null);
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
      const paymentPhone =
        needsPayment && isMobileMoney
          ? normalizePhone((data.paymentPhone || "").trim())
          : undefined;
      setPaymentStatusPhone(paymentPhone ?? null);

      const payment = needsPayment
        ? {
            method: paymentMethod,
            provider: paymentProvider,
            phoneNumber: paymentPhone,
            email: customer.email || undefined,
            customerName: `${customer.firstName} ${customer.lastName}`.trim(),
            ...(cardPayload ? { card: cardPayload } : {}),
            returnUrl,
          }
        : undefined;

      setPaymentPhase("initializing");
      const response = await createOnlineBooking({
        tripId: selectedTrip.id,
        organizationId: selectedTrip.organizationId,
        channel: "online",
        customer,
        passengers: passengersPayload,
        ...(payment ? { payment } : {}),
        mode: reserveMode ? "reserve" : "book",
        idempotencyKey: idempotencyKey ?? generateIdempotencyKey(),
        softHoldHolderId:
          softHoldHolderId ?? ensureSoftHoldHolderId(),
        notes: bookingNotes?.trim() || undefined,
        ...(!reserveMode && selectedPromoCode
          ? { promoCode: selectedPromoCode }
          : {}),
      });

      if (
        !response.payment &&
        !response.checkoutUrl &&
        !(reserveMode && response.booking.reservationActive)
      ) {
        setPaymentPhase("failed");
        setPaymentFailureReason(
          response.instructions ||
            t("paymentNotStarted")
        );
        return;
      }

      setLatestBookingResponse(response);
      if (authUser?.id) {
        const accountBooking: AccountBookingItem = {
          id: response.booking.id,
          reference: response.booking.reference,
          kind: response.booking.kind ?? (reserveMode ? "reservation" : "booking"),
          status: response.booking.status,
          expiresAt: response.booking.expiresAt ?? null,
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
          (reserveMode
            ? t("progressReserveFailedDetail")
            : t("progressBookingFailedDetail"));
        setPaymentPhase("failed");
        setPaymentFailureReason(reason);
        return;
      }

      if (paymentStatus === "pending") {
        setPaymentPhase("awaiting");
        return;
      }

      if (reserveMode && reservationActive) {
        setPaymentPhase("complete");
        return;
      }

      if (!reserveMode && bookingConfirmed) {
        setPaymentPhase("complete");
        return;
      }

      if (!reserveMode && paymentStatus === "paid") {
        setPaymentPhase("paid");
        return;
      }

      setPaymentPhase("awaiting");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : t("paymentNotCompleted");
      setPaymentPhase("failed");
      setPaymentFailureReason(message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const dismissPaymentDialog = useCallback(() => {
    setPaymentPhase("idle");
    setPaymentFailureReason(null);
  }, []);

  /** Cancels the unpaid booking so its seats can be booked again right away. */
  const changePayment = async () => {
    const pending = latestResponse?.booking;
    if (!pending || !paymentLookupContact) return;
    try {
      const current = await lookupOnlineBooking(
        pending.reference,
        paymentLookupContact
      );
      const paid =
        current?.status === "confirmed" ||
        current?.reservationActive ||
        current?.payments?.some((p) => p.status === "paid");
      if (paid) {
        toast.success(t("changeNumberPaid"));
        return;
      }
      if (current?.status === "pending") {
        await cancelOnlineBooking(pending.reference, {
          contact: paymentLookupContact,
          reason: "Passenger changed the payment method before paying",
        });
      }
      dismissPaymentDialog();
      toast.message(t("changeNumberDone"));
    } catch {
      toast.error(t("changeNumberFailed"));
    }
  };

  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    void handleSubmit(onSubmit)(event);
  };

  if (hydrated && seatsToUse.length === 0) {
    return (
      <main className="mx-auto flex min-h-[40vh] w-full max-w-xl flex-col items-center justify-center gap-3 px-4 py-16 text-center">
        <p className="text-sm text-muted-foreground">
          {t("noSeats")}
        </p>
        <Button asChild variant="outline" size="sm">
          <Link
            href={`/${locale}/booking/${tripId}/seats?pax=${passengerCount}`}
          >
            {t("chooseSeats")}
          </Link>
        </Button>
      </main>
    );
  }

  const passengersHref = `/${locale}/booking/${tripId}/passengers`;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:pb-20 lg:px-8">
      <div className="mb-4">
        <Link
          href={passengersHref}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} weight="bold" />
          {t("backToPassengers")}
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
          {t("checkoutTitle")}
        </h1>
      </div>

      {selectedTrip && !tripDeparted && saleBlockMessage && (
        <div
          role="alert"
          className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
        >
          <span>{saleBlockMessage}</span>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() =>
              saleOptions.canBook
                ? setCheckoutMode("book")
                : router.push(`/${locale}/search`)
            }
          >
            {saleOptions.canBook ? t("switchToBook") : t("findAnotherTrip")}
          </Button>
        </div>
      )}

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
          <div className="space-y-8">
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
              reserveMode={reserveMode}
              reservationHoldHours={24}
            />

            <section className="space-y-3 border-t border-border pt-8">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading text-base font-medium text-foreground sm:text-lg">
                    {t("travelers")}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {customer
                      ? t("contactLine", {
                          name: [
                            `${customer.firstName} ${customer.lastName}`,
                            customer.phone,
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        })
                      : null}
                  </p>
                </div>
                <Link
                  href={passengersHref}
                  className="shrink-0 text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
                >
                  {t("edit")}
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
                      {t("seatNumber", { seat: p.seatNumber })}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            {!reserveMode ? (
              <section className="border-t border-border pt-6">
                <button
                  type="button"
                  aria-expanded={promoOpen}
                  onClick={() =>
                    authUser?.id ? setPromoOpen((open) => !open) : openAuthModal()
                  }
                  className="min-h-11 text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
                >
                  {accountPromos.length > 0
                    ? t("promoAvailable", { count: accountPromos.length })
                    : t("promoLink")}
                </button>
                {promoOpen && authUser?.id ? (
                  accountPromos.length > 0 ? (
                    <div className="mt-2 flex flex-col gap-2">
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
                      {t("promoEmpty")}
                    </p>
                  )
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
                totalMinor={summaryTotalMinor}
                discountMinor={discountMinor}
                promoCode={selectedPromoCode || null}
                appliedRules={appliedRules}
                reservationFeeMinor={reserveMode ? reservationFeeMinor : 0}
                reservationFeeIsDefaultPercent={
                  reserveMode && reservationFeeIsDefaultPercent
                }
                bookingFeeMinor={reserveMode ? 0 : bookingFeeMinor}
                reserveMode={reserveMode}
                cta={
                  <>
                    <Button
                      type="submit"
                      size="lg"
                      fullWidth
                      loading={submitting}
                      disabled={
                        holdExpired || tripDeparted || Boolean(saleBlockMessage)
                      }
                      className="h-12 rounded-md bg-primary-500 text-base font-medium text-white hover:bg-primary-600"
                    >
                      {!submitting && (
                        <Lock size={18} weight="bold" aria-hidden="true" />
                      )}
                      <span>
                        {submitting
                          ? reserveMode
                            ? t("processingHold")
                            : t("processing")
                          : reserveMode
                            ? t("payReservationNow", {
                                amount: formatXAF(payableMinor, locale),
                              })
                            : t("payNow", {
                                amount: formatXAF(payableMinor, locale),
                              })}
                      </span>
                    </Button>
                    {reserveMode ? (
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
                  {reserveMode
                    ? t("dueNowReserve")
                    : t("seatCount", { count: seatsToUse.length })}
                </div>
                <div className="tabular-nums font-heading text-lg font-medium text-foreground">
                  {formatXAF(payableMinor, locale)}
                </div>
              </div>
              <Button
                type="submit"
                size="lg"
                loading={submitting}
                disabled={
                  holdExpired || tripDeparted || Boolean(saleBlockMessage)
                }
                className="h-12 rounded-md bg-primary-500 px-6 text-sm font-medium text-white hover:bg-primary-600"
              >
                {!submitting && (
                  <Lock size={16} weight="bold" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? reserveMode
                      ? t("processingHold")
                      : t("processing")
                    : reserveMode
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
        reserveMode={reserveMode}
        failureReason={paymentFailureReason}
        paymentPhone={paymentStatusPhone}
        paymentProvider={paymentProvider}
        expiresAt={
          latestResponse?.booking?.paymentWindowExpiresAt ??
          latestResponse?.booking?.expiresAt
        }
        onChangePayment={changePayment}
        onDismiss={dismissPaymentDialog}
        onRetry={dismissPaymentDialog}
        onSearchAgain={() => router.push(`/${locale}/search`)}
      />
    </main>
  );
}
