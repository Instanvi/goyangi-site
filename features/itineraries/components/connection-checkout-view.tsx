"use client";

import { useMemo, useRef, type FormEvent } from "react";
import Link from "next/link";
import { redirect, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useQueries } from "@tanstack/react-query";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { HoldTimer } from "@/components/checkout/HoldTimer";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import {
  BookingAlert,
  BookingBackLink,
  BookingLoading,
} from "@/features/bookings/components/booking-step-layout";
import { CheckoutPaymentSection } from "@/features/bookings/components/checkout-payment-section";
import { PromoList } from "@/features/bookings/components/checkout-promo";
import {
  checkoutSeatMapQuery,
  useHoldExpiry,
} from "@/features/bookings/hooks/use-booking-step";
import { useSearchResultsHref } from "@/features/bookings/hooks/use-search-results-href";
import {
  useCheckoutPaymentForm,
  useCheckoutPromo,
} from "@/features/bookings/hooks/use-checkout-form";
import {
  buildPaymentInput,
  hasPassengerName,
  passengerFromDraft,
  saleBlockKey,
} from "@/features/bookings/lib/checkout-payload";
import {
  validatePaymentInput,
  type CardPayload,
  type CheckoutPaymentValues,
} from "@/features/bookings/lib/payment-options";
import { useConnectionFare } from "@/features/itineraries/hooks/use-connection-fare";
import { useCreateItinerary } from "@/features/itineraries/hooks/use-itineraries";
import {
  getConnectionSaleOptions,
  resolveSaleMode,
} from "@/features/trips/lib/origin-bookability";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import { formatXAF, generateIdempotencyKey, normalizePhone } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { useBookingStore, type PassengerDraft } from "@/store/booking";

function draftIsComplete(draft: PassengerDraft[] | undefined, pax: number) {
  if (!draft || draft.length !== pax) return false;
  return draft.every((p) => hasPassengerName(p) && Boolean(p.phone?.trim()));
}

function EditableHeading({ title, href }: { title: string; href: string }) {
  const t = useTranslations("checkout");
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-sm font-medium text-foreground">{title}</h2>
      <Link href={href} className="text-xs font-medium text-primary-600 hover:underline">
        {t("edit")}
      </Link>
    </div>
  );
}

export default function ConnectionCheckoutPage() {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const router = useRouter();
  const createItinerary = useCreateItinerary();

  const {
    selectedConnection,
    leg1Seats,
    leg2Seats,
    passengerCount,
    paymentMethod,
    paymentProvider,
    checkoutMode,
    setCheckoutMode,
    setPaymentSelection,
    idempotencyKey,
    customer,
    softHoldHolderId,
    passengersDraft,
    setLatestItineraryResponse,
  } = useBookingStore();

  const { holdExpiresAt, holdExpired, markHoldExpired } = useHoldExpiry();
  const hydrated = useBookingStoreHydrated();
  const authUser = useAuthStore((s) => s.user);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const searchHref = useSearchResultsHref();
  const submittingRef = useRef(false);
  const { accountPromos, selectedPromoCode, setSelectedPromoCode, discountMinor } =
    useCheckoutPromo(authUser?.id);
  const { form, paymentOptions, paymentPhoneError, setPaymentPhoneError } =
    useCheckoutPaymentForm(customer?.phone);

  const legSeatMaps = useQueries({
    queries: [0, 1].map((i) =>
      checkoutSeatMapQuery(selectedConnection?.legs[i]?.tripId)
    ),
  });
  const saleOptions = getConnectionSaleOptions(
    [0, 1].map((i) => {
      const leg = selectedConnection?.legs[i];
      return {
        origin: legSeatMaps[i]?.data?.originStation ?? {
          operatingStatus: leg?.originOperatingStatus,
          connectivity: leg?.originConnectivity,
        },
        departureAt: leg?.departureAt,
      };
    })
  );
  const reserveMode = resolveSaleMode(checkoutMode, saleOptions) === "reserve";
  const blockKey = saleBlockKey(saleOptions, reserveMode);
  const saleBlockMessage = blockKey ? t(blockKey) : null;

  const checkoutPax = Math.max(1, passengerCount);
  const leg1CheckoutCategories = useMemo(
    () =>
      passengersDraft
        .slice(0, checkoutPax)
        .map((passenger) => passenger.ticketCategoryId),
    [passengersDraft, checkoutPax]
  );
  const leg2CheckoutCategories = useMemo(
    () =>
      passengersDraft
        .slice(0, checkoutPax)
        .map((passenger) => passenger.leg2TicketCategoryId),
    [passengersDraft, checkoutPax]
  );
  const fare = useConnectionFare(
    selectedConnection,
    leg1Seats,
    leg2Seats,
    passengerCount,
    { leg1: leg1CheckoutCategories, leg2: leg2CheckoutCategories }
  );

  if (!hydrated) return <BookingLoading />;

  if (!selectedConnection || leg1Seats.length === 0 || leg2Seats.length === 0) {
    redirect(searchHref);
  }

  const pax = Math.max(1, passengerCount);
  const passengersHref = `/${locale}/booking/connection/passengers`;

  if (
    !customer?.firstName ||
    !draftIsComplete(passengersDraft, pax) ||
    leg1Seats.length < pax ||
    leg2Seats.length < pax
  ) {
    redirect(passengersHref);
  }

  const [leg1, leg2] = selectedConnection.legs;
  const payableMinor = reserveMode
    ? fare.reserveMinor
    : Math.max(0, fare.bookMinor - discountMinor);

  const onSubmit = async (data: CheckoutPaymentValues) => {
    if (submittingRef.current) return;
    if (!leg1 || !leg2 || !customer) return;
    if (saleBlockMessage) {
      toast.error(saleBlockMessage);
      return;
    }

    const contactPhone = normalizePhone(customer.phone || "");
    setPaymentPhoneError(null);

    if (reserveMode && !authUser?.id) {
      toast.error(t("signInToReserve"));
      openAuthModal();
      return;
    }

    let card: CardPayload | undefined;
    if (!reserveMode) {
      const check = validatePaymentInput({
        values: data,
        paymentMethod,
        paymentProvider,
        t: (key, values) => t(key as "errorCard", values),
      });
      if (!check.ok) {
        if (check.field === "phone") setPaymentPhoneError(check.message);
        toast.error(check.message);
        return;
      }
      card = check.cardPayload;
    }

    submittingRef.current = true;

    const buildPassengers = (seats: string[], leg: 1 | 2) =>
      seats.slice(0, pax).map((seatNumber, i) => {
        const draft = passengersDraft[i]!;
        const fallback =
          legSeatMaps[leg - 1]?.data?.ticketCategories?.[0]?.id;
        return {
          ...passengerFromDraft(draft, seatNumber),
          ticketCategoryId:
            (leg === 2 ? draft.leg2TicketCategoryId : draft.ticketCategoryId) ||
            fallback ||
            undefined,
        };
      });

    try {
      const response = await createItinerary.mutateAsync({
        channel: "online",
        mode: reserveMode ? "reserve" : "book",
        idempotencyKey: idempotencyKey ?? generateIdempotencyKey(),
        softHoldHolderId: softHoldHolderId ?? undefined,
        customer: {
          firstName: customer.firstName,
          lastName: customer.lastName,
          phone: contactPhone,
          email: customer.email,
          preferredLanguage: locale.startsWith("fr") ? "fr" : "en",
        },
        legs: [
          { legSequence: 1, tripId: leg1.tripId, passengers: buildPassengers(leg1Seats, 1) },
          { legSequence: 2, tripId: leg2.tripId, passengers: buildPassengers(leg2Seats, 2) },
        ],
        ...(!reserveMode
          ? {
              payment: buildPaymentInput({
                method: paymentMethod,
                provider: paymentProvider,
                // MoMo payer field only — never silently substitute booking contact.
                phoneNumber:
                  paymentMethod === "mobile_money"
                    ? normalizePhone((data.paymentPhone || "").trim())
                    : undefined,
                customer,
                card,
                returnPath: `/${locale}/account`,
              }),
              ...(selectedPromoCode ? { promoCode: selectedPromoCode } : {}),
            }
          : {}),
      });

      if (!reserveMode && !response.payment && !response.checkoutUrl) {
        toast.error(response.instructions || t("paymentNotStarted"));
        return;
      }

      setLatestItineraryResponse(response);
      if (response.checkoutUrl) {
        window.location.assign(response.checkoutUrl);
        return;
      }
      toast.success(
        reserveMode
          ? t("reserveSuccess")
          : t("itineraryCreated", { reference: response.itinerary.reference })
      );
      // Opens the journey itself: it follows the payment, then shows the QR codes.
      const params = new URLSearchParams({
        ref: response.itinerary.reference,
        contact: contactPhone || customer.email || "",
      });
      router.push(`/${locale}/manage?${params.toString()}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("itineraryFailed"));
    } finally {
      submittingRef.current = false;
    }
  };

  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    void form.handleSubmit(onSubmit)(event);
  };

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-6 sm:py-8">
      <BookingBackLink href={passengersHref}>{t("backToPassengers")}</BookingBackLink>

      <BookingStepper
        currentStep={4}
        connection
        canReachSeats
        canReachPassengers
        canReachCheckout
        searchHref={searchHref}
      />

      <h1 className="font-heading text-lg font-medium text-foreground sm:text-xl">
        {t("checkoutTitle")}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {leg1?.origin} → {leg2?.destination} · {formatXAF(payableMinor, locale)}
        {discountMinor > 0 && !reserveMode ? (
          <span className="ml-1 text-emerald-700 dark:text-emerald-400">
            (−{formatXAF(discountMinor, locale)})
          </span>
        ) : null}
      </p>

      {reserveMode && !authUser?.id ? (
        <BookingAlert
          className="mt-4"
          message={t("signInToReserve")}
          actionLabel={t("signIn")}
          onAction={() => openAuthModal()}
        />
      ) : null}

      {saleBlockMessage ? (
        <BookingAlert
          className="mt-4"
          message={saleBlockMessage}
          actionLabel={saleOptions.canBook ? t("switchToBook") : t("findAnotherTrip")}
          onAction={() =>
            saleOptions.canBook
              ? setCheckoutMode("book")
              : router.push(searchHref)
          }
        />
      ) : null}

      <div className="mt-4">
        <HoldTimer
          holdExpiresAt={holdExpiresAt}
          onExpired={markHoldExpired}
          onReselect={() => router.push(`/${locale}/booking/connection/seats?pax=${pax}`)}
        />
      </div>

      <Form {...form}>
        <form
          className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-5"
          onSubmit={onFormSubmit}
          noValidate
        >
          <div>
            <EditableHeading title={t("bookingContact")} href={passengersHref} />
            <p className="mt-2 text-sm text-foreground">
              {customer.firstName} {customer.lastName}
            </p>
            <p className="text-xs text-muted-foreground">{customer.phone}</p>
          </div>

          <div className="border-t border-border pt-4">
            <EditableHeading
              title={t("passengerCount", { count: pax })}
              href={passengersHref}
            />
            <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
              {passengersDraft.slice(0, pax).map((traveler, index) => (
                <li
                  key={`${traveler.firstName}-${traveler.lastName}-${index}`}
                  className="px-3 py-3 text-sm"
                >
                  <div className="font-medium text-foreground">
                    {traveler.firstName} {traveler.lastName}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {t("legSeats", {
                      first: leg1Seats[index] ?? "—",
                      second: leg2Seats[index] ?? "—",
                    })}
                    {traveler.phone ? ` · ${traveler.phone}` : ""}
                  </div>
                  {traveler.ticketCategoryId || traveler.leg2TicketCategoryId ? (
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {[
                        legSeatMaps[0]?.data?.ticketCategories?.find(
                          (category) => category.id === traveler.ticketCategoryId
                        )?.name,
                        legSeatMaps[1]?.data?.ticketCategories?.find(
                          (category) => category.id === traveler.leg2TicketCategoryId
                        )?.name,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>

          {!reserveMode ? (
            <div className="space-y-2 border-t border-border pt-4">
              <h2 className="text-sm font-medium text-foreground">{t("promoTitle")}</h2>
              {authUser?.id ? (
                accountPromos.length > 0 ? (
                  <PromoList
                    compact
                    promos={accountPromos}
                    selectedCode={selectedPromoCode}
                    onSelect={setSelectedPromoCode}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">{t("promoNone")}</p>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  className="text-sm font-medium text-primary-600 hover:underline"
                >
                  {t("promoLink")}
                </button>
              )}
            </div>
          ) : null}

          {!reserveMode ? (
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
              reserveMode={false}
              paymentPhoneInputId="connectionPaymentPhone"
            />
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
              {t("reserveOnlyNotice")}
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            loading={createItinerary.isPending}
            disabled={createItinerary.isPending || holdExpired || Boolean(saleBlockMessage)}
          >
            {createItinerary.isPending
              ? reserveMode
                ? t("processingHold")
                : t("processing")
              : reserveMode
                ? t("modeHold")
                : t("payNow", { amount: formatXAF(payableMinor, locale) })}
          </Button>
        </form>
      </Form>
    </main>
  );
}
