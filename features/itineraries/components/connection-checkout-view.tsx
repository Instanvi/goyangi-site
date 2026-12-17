"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { redirect, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft } from "@phosphor-icons/react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useCreateItinerary } from "@/features/itineraries/hooks/use-itineraries";
import { CheckoutPaymentSection } from "@/features/bookings/components/checkout-payment-section";
import { getTripSeats } from "@/features/seats/api/seats.service";
import { isReserveOnlyOrigin } from "@/features/trips/lib/origin-bookability";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { getAccountPromocodes } from "@/lib/api/auth";
import type { PassengerDraft } from "@/store/booking";
import { useBookingStore } from "@/store/booking";
import { useAuthStore } from "@/store/auth";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import type {
  IdDocType,
  PassengerGender,
  PaymentMethod,
  PaymentProvider,
} from "@/lib/types";
import {
  cn,
  formatXAF,
  generateIdempotencyKey,
  isValidCameroonPhone,
  normalizePhone,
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
    setPaymentSelection,
    idempotencyKey,
    customer,
    passengersDraft,
    setLatestItineraryResponse,
  } = useBookingStore();

  const hydrated = useBookingStoreHydrated();
  const authUser = useAuthStore((s) => s.user);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const [paymentPhoneError, setPaymentPhoneError] = useState<string | null>(
    null
  );
  const [selectedPromoCode, setSelectedPromoCode] = useState("");

  const { data: accountPromos = [] } = useQuery({
    queryKey: ["account-promocodes", authUser?.id],
    queryFn: getAccountPromocodes,
    enabled: Boolean(authUser?.id),
    staleTime: 60_000,
  });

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
  const reserveOnly =
    isReserveOnlyOrigin(legSeatMaps[0]?.data?.originStation) ||
    isReserveOnlyOrigin(legSeatMaps[1]?.data?.originStation);

  if (!hydrated) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center text-sm text-muted-foreground">
        Loading…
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
  const isCard = paymentMethod === "card";
  const selectedPromo = accountPromos.find((p) => p.code === selectedPromoCode);
  const discountMinor = selectedPromo?.discountMinor ?? 0;
  const payableMinor = Math.max(
    0,
    selectedConnection.grandTotalMinor - discountMinor
  );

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

  const onSubmit = async (data: PaymentFormValues) => {
    if (!leg1 || !leg2 || !customer) return;

    const contactPhone = normalizePhone(customer.phone || "");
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
      toast.error(
        "Sign in to reserve seats. Your hold starts after the reservation fee is paid."
      );
      router.push(`/${locale}/account`);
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
        mode: reserveOnly ? "reserve" : "book",
        holdMinutes: 20,
        idempotencyKey: idempotencyKey ?? generateIdempotencyKey(),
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
      });

      if (!response.payment && !response.checkoutUrl) {
        toast.error(
          response.instructions ||
            "Payment could not be started. Please try again."
        );
        return;
      }

      setLatestItineraryResponse(response);
      if (response.checkoutUrl) {
        window.location.assign(response.checkoutUrl);
        return;
      }
      toast.success(
        response.instructions ||
          (reserveOnly
            ? t("reserveSuccess")
            : `Itinerary ${response.itinerary.reference} created`)
      );
      router.push(`/${locale}/account`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not create connecting journey. Please try again."
      );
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
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} weight="bold" />
          Back to passengers
        </Link>
      </div>

      <BookingStepper
        currentStep={4}
        connection
        canReachSeats
        canReachPassengers
        canReachCheckout
      />

      <h1 className="font-heading text-lg font-semibold text-foreground sm:text-xl">
        Checkout
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {leg1?.origin} → {leg2?.destination} · {formatXAF(payableMinor, locale)}
        {discountMinor > 0 ? (
          <span className="ml-1 text-emerald-700 dark:text-emerald-400">
            (−{formatXAF(discountMinor, locale)})
          </span>
        ) : null}
      </p>

      <Form {...form}>
        <form
          className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-5"
          onSubmit={onFormSubmit}
          noValidate
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                Booking contact
              </h2>
              <Link
                href={`/${locale}/booking/connection/passengers`}
                className="text-xs font-medium text-primary-600 hover:underline"
              >
                Edit
              </Link>
            </div>
            <p className="mt-2 text-sm text-foreground">
              {customer.firstName} {customer.lastName}
            </p>
            <p className="text-xs text-muted-foreground">{customer.phone}</p>
          </div>

          <div className="border-t border-border pt-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                Travelers ({pax})
              </h2>
              <Link
                href={`/${locale}/booking/connection/passengers`}
                className="text-xs font-medium text-primary-600 hover:underline"
              >
                Edit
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
                    Leg 1 · {leg1Seats[index] ?? "—"} · Leg 2 ·{" "}
                    {leg2Seats[index] ?? "—"}
                    {traveler.phone ? ` · ${traveler.phone}` : ""}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <h2 className="text-sm font-semibold text-foreground">
              {t("promoTitle")}
            </h2>
            <p className="text-xs text-muted-foreground">{t("promoHint")}</p>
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
                {t("promoSignIn")}
              </button>
            )}
          </div>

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
            paymentPhoneInputId="connectionPaymentPhone"
          />

          <Button
            type="submit"
            className="w-full"
            loading={createItinerary.isPending}
            disabled={createItinerary.isPending}
          >
            {createItinerary.isPending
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
          </Button>
        </form>
      </Form>
    </main>
  );
}
