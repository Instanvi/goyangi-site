"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { redirect, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft } from "@phosphor-icons/react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useCreateItinerary } from "@/features/itineraries/hooks/use-itineraries";
import { CheckoutPaymentSection } from "@/features/bookings/components/checkout-payment-section";
import {
  buildPaymentOptions,
  checkoutPaymentSchema,
  validatePaymentInput,
  type CheckoutPaymentValues,
} from "@/features/bookings/lib/payment-options";
import { getTripSeats } from "@/features/seats/api/seats.service";
import {
  getConnectionSaleOptions,
  resolveSaleMode,
} from "@/features/trips/lib/origin-bookability";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { HoldTimer } from "@/components/checkout/HoldTimer";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { getAccountPromocodes } from "@/lib/api/auth";
import { useConnectionFare } from "@/features/itineraries/hooks/use-connection-fare";
import type { PassengerDraft } from "@/store/booking";
import { useBookingStore } from "@/store/booking";
import { useAuthStore } from "@/store/auth";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import type {
  IdDocType,
  PassengerGender,
} from "@/lib/types";
import {
  cn,
  formatXAF,
  generateIdempotencyKey,
  normalizePhone,
} from "@/lib/utils";

function identityFromDraft(draft: PassengerDraft, seatNumber: string) {
  return {
    firstName: draft.firstName.trim(),
    lastName: draft.lastName.trim(),
    phone: normalizePhone(draft.phone),
    seatNumber,
    gender: (draft.gender || undefined) as PassengerGender | undefined,
    idDocType: (draft.idDocType || undefined) as IdDocType | undefined,
    idDocNumber: draft.idDocNumber?.trim() || undefined,
    luggageCount: Number.isFinite(draft.luggageCount) ? draft.luggageCount : 0,
  };
}

function draftIsComplete(draft: PassengerDraft[] | undefined, pax: number) {
  if (!draft || draft.length !== pax) return false;
  return draft.every(
    (p) =>
      p.firstName.trim().length >= 2 &&
      p.lastName.trim().length >= 2 &&
      Boolean(p.phone?.trim())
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

  const holdExpiresAt = useBookingStore((s) => s.holdExpiresAt);
  const [holdExpired, setHoldExpired] = useState(false);
  const markHoldExpired = useCallback(() => setHoldExpired(true), []);
  const hydrated = useBookingStoreHydrated();
  const authUser = useAuthStore((s) => s.user);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const submittingRef = useRef(false);
  const [paymentPhoneError, setPaymentPhoneError] = useState<string | null>(
    null
  );
  const [selectedPromoCode, setSelectedPromoCode] = useState("");
  const paymentOptions = useMemo(() => buildPaymentOptions(t), [t]);

  const { data: accountPromos = [] } = useQuery({
    queryKey: ["account-promocodes", authUser?.id],
    queryFn: getAccountPromocodes,
    enabled: Boolean(authUser?.id),
    staleTime: 60_000,
  });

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

  const leg1TripId = selectedConnection?.legs[0]?.tripId;
  const leg2TripId = selectedConnection?.legs[1]?.tripId;
  const legSeatMaps = useQueries({
    queries: [
      {
        queryKey: ["trip-seats-checkout", leg1TripId],
        queryFn: () => getTripSeats(leg1TripId!),
        enabled: Boolean(leg1TripId),
        staleTime: 60_000,
      },
      {
        queryKey: ["trip-seats-checkout", leg2TripId],
        queryFn: () => getTripSeats(leg2TripId!),
        enabled: Boolean(leg2TripId),
        staleTime: 60_000,
      },
    ],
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

  const fare = useConnectionFare(
    selectedConnection,
    leg1Seats,
    leg2Seats,
    passengerCount
  );

  if (!hydrated) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center text-sm text-muted-foreground">
        {t("loading")}
      </main>
    );
  }

  if (!selectedConnection || leg1Seats.length === 0 || leg2Seats.length === 0) {
    redirect(`/${locale}/search`);
  }

  const pax = Math.max(1, passengerCount);

  if (
    !customer?.firstName ||
    !draftIsComplete(passengersDraft, pax) ||
    leg1Seats.length < pax ||
    leg2Seats.length < pax
  ) {
    redirect(`/${locale}/booking/connection/passengers`);
  }

  const [leg1, leg2] = selectedConnection.legs;
  const isMobileMoney = paymentMethod === "mobile_money";
  const selectedPromo = accountPromos.find((p) => p.code === selectedPromoCode);
  const discountMinor = selectedPromo?.discountMinor ?? 0;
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
      toast.error(
        t("signInToReserve")
      );
      router.push(`/${locale}/account`);
      return;
    }

    let cardPayload:
      | { number: string; expiry_month: string; expiry_year: string; cvv: string }
      | undefined;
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
      cardPayload = check.cardPayload;
    }

    submittingRef.current = true;

    const buildPassengers = (seats: string[]) =>
      seats.slice(0, pax).map((seatNumber, i) =>
        identityFromDraft(passengersDraft[i]!, seatNumber)
      );

    const returnUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/${locale}/account`
        : undefined;

    // MoMo payer field only — never silently substitute booking contact.
    const paymentPhone = isMobileMoney
      ? normalizePhone((data.paymentPhone || "").trim())
      : undefined;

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
          {
            legSequence: 1,
            tripId: leg1.tripId,
            passengers: buildPassengers(leg1Seats),
          },
          {
            legSequence: 2,
            tripId: leg2.tripId,
            passengers: buildPassengers(leg2Seats),
          },
        ],
        ...(!reserveMode
          ? {
              payment: {
                method: paymentMethod,
                provider: paymentProvider,
                phoneNumber: paymentPhone,
                email: customer.email || undefined,
                customerName: `${customer.firstName} ${customer.lastName}`.trim(),
                ...(cardPayload ? { card: cardPayload } : {}),
                returnUrl,
              },
              ...(selectedPromoCode ? { promoCode: selectedPromoCode } : {}),
            }
          : {}),
      });

      if (!reserveMode && !response.payment && !response.checkoutUrl) {
        toast.error(
          response.instructions ||
            t("paymentNotStarted")
        );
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
      toast.error(
        err instanceof Error
          ? err.message
          : t("itineraryFailed")
      );
    } finally {
      submittingRef.current = false;
    }
  };

  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    void handleSubmit(onSubmit)(event);
  };

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-6 sm:py-8">
      <div className="mb-4">
        <Link
          href={`/${locale}/booking/connection/passengers`}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} weight="bold" />
          {t("backToPassengers")}
        </Link>
      </div>

      <BookingStepper
        currentStep={4}
        connection
        canReachSeats
        canReachPassengers
        canReachCheckout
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

      {saleBlockMessage ? (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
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
      ) : null}

      <div className="mt-4">
        <HoldTimer
          holdExpiresAt={holdExpiresAt}
          onExpired={markHoldExpired}
          onReselect={() => router.push(`/${locale}/booking/connection/seats`)}
        />
      </div>

      <Form {...form}>
        <form
          className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-5"
          onSubmit={onFormSubmit}
          noValidate
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-foreground">
                {t("bookingContact")}
              </h2>
              <Link
                href={`/${locale}/booking/connection/passengers`}
                className="text-xs font-medium text-primary-600 hover:underline"
              >
                {t("edit")}
              </Link>
            </div>
            <p className="mt-2 text-sm text-foreground">
              {customer.firstName} {customer.lastName}
            </p>
            <p className="text-xs text-muted-foreground">{customer.phone}</p>
          </div>

          <div className="border-t border-border pt-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-foreground">
                {t("passengerCount", { count: pax })}
              </h2>
              <Link
                href={`/${locale}/booking/connection/passengers`}
                className="text-xs font-medium text-primary-600 hover:underline"
              >
                {t("edit")}
              </Link>
            </div>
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
                </li>
              ))}
            </ul>
          </div>

          {!reserveMode ? (
            <div className="space-y-2 border-t border-border pt-4">
              <h2 className="text-sm font-medium text-foreground">
                {t("promoTitle")}
              </h2>
              {authUser?.id ? (
                accountPromos.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                      <input
                        type="radio"
                        name="promoCode"
                        checked={!selectedPromoCode}
                        onChange={() => setSelectedPromoCode("")}
                        className="accent-primary-500"
                      />
                      {t("promoNone")}
                    </label>
                    {accountPromos.map((p) => (
                      <label
                        key={p.assignmentId}
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm",
                          selectedPromoCode === p.code
                            ? "border-primary-500 bg-primary-500/5"
                            : "border-border"
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="promoCode"
                            checked={selectedPromoCode === p.code}
                            onChange={() => setSelectedPromoCode(p.code)}
                            className="accent-primary-500"
                          />
                          <span className="font-medium tracking-wide">
                            {p.code}
                          </span>
                        </span>
                        <span className="tabular-nums text-emerald-700 dark:text-emerald-400">
                          −{formatXAF(p.discountMinor, locale)}
                        </span>
                      </label>
                    ))}
                  </div>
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
            disabled={
              createItinerary.isPending ||
              holdExpired ||
              Boolean(saleBlockMessage)
            }
          >
            {createItinerary.isPending
              ? reserveMode
                ? t("processingHold")
                : t("processing")
              : reserveMode
                ? t("modeHold")
                : t("payNow", {
                    amount: formatXAF(payableMinor, locale),
                  })}
          </Button>
        </form>
      </Form>
    </main>
  );
}
