"use client";

import { use, useEffect, useMemo, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Lock } from "@phosphor-icons/react";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { HoldTimer } from "@/components/checkout/HoldTimer";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import {
  BookingAlert,
  BookingBackLink,
  MobileBookingBar,
  NoSeatsState,
} from "@/features/bookings/components/booking-step-layout";
import { BookingTripSummary } from "@/features/bookings/components/booking-trip-summary";
import { CheckoutChangePolicy } from "@/features/bookings/components/checkout-change-policy";
import { CheckoutPaymentSection } from "@/features/bookings/components/checkout-payment-section";
import { CheckoutPromoSection } from "@/features/bookings/components/checkout-promo";
import { CheckoutTravelers } from "@/features/bookings/components/checkout-travelers";
import { PaymentProgressDialog } from "@/features/bookings/components/payment-progress";
import { useBookingStep } from "@/features/bookings/hooks/use-booking-step";
import { useSearchResultsHref } from "@/features/bookings/hooks/use-search-results-href";
import {
  useCheckoutPaymentForm,
  useCheckoutPromo,
} from "@/features/bookings/hooks/use-checkout-form";
import { useCheckoutPayment } from "@/features/bookings/hooks/use-checkout-payment";
import {
  buildPaymentInput,
  buildSeatQuoteInput,
  hasPassengerName,
  passengerFromDraft,
  saleBlockKey,
} from "@/features/bookings/lib/checkout-payload";
import {
  computeBookingFare,
  resolveQuotedFare,
} from "@/features/bookings/lib/fare";
import {
  validatePaymentInput,
  type CardPayload,
  type CheckoutPaymentValues,
} from "@/features/bookings/lib/payment-options";
import { useSeatQuote } from "@/features/pricing/hooks/use-pricing";
import {
  getSaleOptions,
  resolveSaleMode,
} from "@/features/trips/lib/origin-bookability";
import {
  cn,
  formatXAF,
  generateIdempotencyKey,
  hasDeparted,
  normalizePhone,
  routeStopId,
} from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { useBookingStore } from "@/store/booking";

function PayButton({
  label,
  submitting,
  disabled,
  compact = false,
}: {
  label: string;
  submitting: boolean;
  disabled: boolean;
  compact?: boolean;
}) {
  return (
    <Button
      type="submit"
      size="lg"
      fullWidth={!compact}
      loading={submitting}
      disabled={disabled}
      className={cn(
        "h-12 rounded-md bg-primary-500 font-medium text-white hover:bg-primary-600",
        compact ? "px-6 text-sm" : "text-base"
      )}
    >
      {!submitting && (
        <Lock size={compact ? 16 : 18} weight="bold" aria-hidden="true" />
      )}
      <span>{label}</span>
    </Button>
  );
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

  const {
    selectedTrip,
    selectedSeats,
    boardingStopId,
    alightingStopId,
    segmentPriceMinor,
    softHoldHolderId,
    idempotencyKey,
    customer,
    passengersDraft,
    bookingNotes,
    paymentMethod,
    paymentProvider,
    checkoutMode,
    setCheckoutMode,
    setPaymentSelection,
    ensureSoftHoldHolderId,
  } = useBookingStore();

  const authUser = useAuthStore((s) => s.user);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const {
    hydrated,
    seatMap,
    seatsHref,
    holdExpiresAt,
    holdExpired,
    markHoldExpired,
  } = useBookingStep(tripId);
  const { accountPromos, selectedPromoCode, setSelectedPromoCode, discountMinor } =
    useCheckoutPromo(authUser?.id);
  const { form, paymentOptions, paymentPhoneError, setPaymentPhoneError } =
    useCheckoutPaymentForm(customer?.phone);

  const passengersHref = `/${locale}/booking/${tripId}/passengers`;
  const searchHref = useSearchResultsHref();

  useEffect(() => {
    if (!hydrated || selectedSeats.length === 0) return;
    const seatsMatch =
      passengersDraft.length === selectedSeats.length &&
      passengersDraft.every((p, i) => p.seatNumber === selectedSeats[i]);
    if (seatsMatch && passengersDraft.every(hasPassengerName) && customer?.firstName) {
      return;
    }
    toast.message(t("addPassengersFirst"));
    router.replace(passengersHref);
  }, [hydrated, selectedSeats, passengersDraft, customer?.firstName, passengersHref, router, t]);

  const quoteSeatsInput = useMemo(
    () =>
      buildSeatQuoteInput({
        tripId,
        seats: passengersDraft,
        boardingStopId,
        alightingStopId,
      }),
    [tripId, passengersDraft, boardingStopId, alightingStopId]
  );
  const quoteQuery = useSeatQuote(quoteSeatsInput);
  const fare = resolveQuotedFare({
    quote: quoteQuery.data,
    fallback: computeBookingFare({
      passengers: passengersDraft,
      // Whole-route prices are wrong for a partial ride; the quote has the real ones.
      ticketCategories: [],
      unitPriceMinor: segmentPriceMinor ?? selectedTrip?.priceMinor ?? 5000,
      seatCount: selectedSeats.length || passengersDraft.length,
    }),
  });

  const tripDeparted = Boolean(
    selectedTrip && hasDeparted(selectedTrip.departureAt)
  );
  const saleOptions = getSaleOptions({
    origin: seatMap?.originStation ?? {
      operatingStatus: selectedTrip?.originOperatingStatus,
      connectivity: selectedTrip?.originConnectivity,
    },
    departureAt: selectedTrip?.tripDepartureAt ?? selectedTrip?.departureAt,
    allowReservations: selectedTrip?.allowOnlineReservations,
  });
  const reserveMode = resolveSaleMode(checkoutMode, saleOptions) === "reserve";
  const blockKey = saleBlockKey(saleOptions, reserveMode);
  const saleBlockMessage = blockKey ? t(blockKey) : null;
  const bookTotalMinor = Math.max(0, fare.amountDueToBookMinor - discountMinor);
  const payableMinor = reserveMode
    ? Math.max(0, fare.amountDueToReserveMinor)
    : bookTotalMinor;
  const payableLabel = formatXAF(payableMinor, locale);

  const payment = useCheckoutPayment(reserveMode);

  const onSubmit = async (data: CheckoutPaymentValues) => {
    if (payment.submitting) return;
    if (!selectedTrip || !customer || holdExpired || tripDeparted || saleBlockMessage) {
      if (tripDeparted) toast.error(t("tripDeparted"));
      if (saleBlockMessage) toast.error(saleBlockMessage);
      return;
    }
    if (passengersDraft.length === 0 || selectedSeats.length === 0) {
      toast.error(t("selectSeatsFirst"));
      router.replace(seatsHref);
      return;
    }

    setPaymentPhoneError(null);

    if (reserveMode && !authUser?.id) {
      toast.error(t("signInToReserve"));
      openAuthModal();
      return;
    }

    const needsPayment = !(reserveMode && payableMinor <= 0);
    let card: CardPayload | undefined;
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
      card = check.cardPayload;
    }

    await payment.submit(() => ({
      tripId: selectedTrip.id,
      organizationId: selectedTrip.organizationId,
      channel: "online",
      customer,
      passengers: passengersDraft.map((p) => ({
        ...passengerFromDraft(p),
        boardingStopId: routeStopId(boardingStopId),
        alightingStopId: routeStopId(alightingStopId),
      })),
      ...(needsPayment
        ? {
            payment: buildPaymentInput({
              method: paymentMethod,
              provider: paymentProvider,
              // MoMo must use the payer field only — never silently substitute contact.
              phoneNumber:
                paymentMethod === "mobile_money"
                  ? normalizePhone((data.paymentPhone || "").trim())
                  : undefined,
              customer,
              card,
              returnPath: `/${locale}/booking/${selectedTrip.id}/ticket`,
            }),
          }
        : {}),
      mode: reserveMode ? "reserve" : "book",
      idempotencyKey: idempotencyKey ?? generateIdempotencyKey(),
      softHoldHolderId: softHoldHolderId ?? ensureSoftHoldHolderId(),
      notes: bookingNotes?.trim() || undefined,
      ...(!reserveMode && selectedPromoCode
        ? { promoCode: selectedPromoCode }
        : {}),
    }));
  };

  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    void form.handleSubmit(onSubmit)(event);
  };

  if (hydrated && selectedSeats.length === 0) {
    return <NoSeatsState seatsHref={seatsHref} />;
  }

  const payLabel = payment.submitting
    ? reserveMode
      ? t("processingHold")
      : t("processing")
    : reserveMode
      ? t("payReservationNow", { amount: payableLabel })
      : t("payNow", { amount: payableLabel });
  const payDisabled = holdExpired || tripDeparted || Boolean(saleBlockMessage);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:pb-20 lg:px-8">
      <BookingBackLink href={passengersHref}>{t("backToPassengers")}</BookingBackLink>

      <BookingStepper
        currentStep={4}
        tripId={tripId}
        canReachSeats
        canReachPassengers={selectedSeats.length > 0}
        canReachCheckout={passengersDraft.length > 0 && Boolean(customer?.firstName)}
        searchHref={searchHref}
      />

      <div className="mb-6 mt-2">
        <h1 className="font-heading text-lg font-medium text-black sm:text-xl">
          {t("checkoutTitle")}
        </h1>
      </div>

      {selectedTrip && !tripDeparted && saleBlockMessage && (
        <BookingAlert
          className="mb-8 py-3.5"
          message={saleBlockMessage}
          actionLabel={saleOptions.canBook ? t("switchToBook") : t("findAnotherTrip")}
          onAction={() =>
            saleOptions.canBook ? setCheckoutMode("book") : router.push(searchHref)
          }
        />
      )}

      {tripDeparted && (
        <BookingAlert
          className="mb-8 py-3.5"
          message={t("tripDeparted")}
          actionLabel={t("findAnotherTrip")}
          onAction={() => router.push(searchHref)}
        />
      )}

      <HoldTimer
        holdExpiresAt={holdExpiresAt}
        onExpired={markHoldExpired}
        onReselect={() => router.push(seatsHref)}
      />

      <Form {...form}>
        <form
          onSubmit={onFormSubmit}
          className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14"
          noValidate
        >
          <div className="space-y-8">
            {reserveMode && !authUser?.id ? (
              <BookingAlert
                message={t("signInToReserve")}
                actionLabel={t("signIn")}
                onAction={() => openAuthModal()}
              />
            ) : null}

            <CheckoutPaymentSection
              control={form.control}
              setValue={form.setValue}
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

            <CheckoutTravelers
              customer={customer}
              passengers={passengersDraft}
              editHref={passengersHref}
              ticketTypeName={(passenger) =>
                seatMap?.ticketCategories?.find(
                  (category) => category.id === passenger.ticketCategoryId
                )?.name
              }
            />

            {!reserveMode ? (
              <CheckoutPromoSection
                promos={accountPromos}
                selectedCode={selectedPromoCode}
                onSelect={setSelectedPromoCode}
              />
            ) : null}

            <CheckoutChangePolicy organizationId={selectedTrip?.organizationId} />
          </div>

          <aside>
            {selectedTrip ? (
              <BookingTripSummary
                trip={selectedTrip}
                seats={selectedSeats}
                subtotalMinor={fare.subtotalMinor}
                serviceFeeMinor={fare.serviceFeeMinor}
                totalMinor={bookTotalMinor}
                discountMinor={discountMinor}
                promoCode={selectedPromoCode || null}
                appliedRules={fare.appliedRules}
                reservationFeeMinor={reserveMode ? fare.reservationFeeMinor : 0}
                reservationFeeIsDefaultPercent={
                  reserveMode && fare.reservationFeeIsDefaultPercent
                }
                bookingFeeMinor={reserveMode ? 0 : fare.bookingFeeMinor}
                reserveMode={reserveMode}
                cta={
                  <>
                    <PayButton
                      label={payLabel}
                      submitting={payment.submitting}
                      disabled={payDisabled}
                    />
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

          <MobileBookingBar
            label={
              reserveMode
                ? t("dueNowReserve")
                : t("seatCount", { count: selectedSeats.length })
            }
            amount={payableLabel}
          >
            <PayButton
              compact
              label={payLabel}
              submitting={payment.submitting}
              disabled={payDisabled}
            />
          </MobileBookingBar>
        </form>
      </Form>

      <PaymentProgressDialog
        phase={payment.phase}
        reserveMode={reserveMode}
        failureReason={payment.failureReason}
        paymentPhone={payment.paymentPhone}
        paymentProvider={paymentProvider}
        expiresAt={payment.expiresAt}
        onChangePayment={payment.changePayment}
        onDismiss={payment.dismiss}
        onRetry={payment.dismiss}
        onSearchAgain={() => router.push(searchHref)}
      />
    </main>
  );
}
