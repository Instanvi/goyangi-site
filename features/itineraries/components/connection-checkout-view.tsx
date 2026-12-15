"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { redirect, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle } from "@phosphor-icons/react";
import Image from "next/image";
import { useCreateItinerary } from "@/features/itineraries/hooks/use-itineraries";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { CheckoutPhoneField } from "@/components/checkout/CheckoutPhoneField";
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
import type { PassengerDraft } from "@/store/booking";
import { useBookingStore } from "@/store/booking";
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
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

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
    checkoutMode,
    setCheckoutMode,
    paymentMethod,
    paymentProvider,
    setPaymentSelection,
    idempotencyKey,
    customer,
    passengersDraft,
    setLatestItineraryResponse,
  } = useBookingStore();

  const hydrated = useBookingStoreHydrated();
  const [paymentPhoneError, setPaymentPhoneError] = useState<string | null>(
    null
  );

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      paymentPhone: customer?.phone ?? "",
    },
  });

  const { control, handleSubmit, setValue, getValues } = form;

  useEffect(() => {
    if (customer?.phone && !getValues("paymentPhone")) {
      setValue("paymentPhone", customer.phone);
    }
  }, [customer?.phone, getValues, setValue]);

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

  const onSubmit = async (data: PaymentFormValues) => {
    if (!leg1 || !leg2 || !customer) return;

    const contactPhone = normalizePhone(customer.phone || "");
    setPaymentPhoneError(null);

    if (checkoutMode === "book" && isMobileMoney) {
      const payerPhone = (data.paymentPhone || customer.phone || "").trim();
      if (!isValidCameroonPhone(payerPhone)) {
        const message = `Enter a valid ${
          paymentProvider === "orange_money" ? "Orange Money" : "MTN MoMo"
        } number (+237 6XX XXX XXX)`;
        setPaymentPhoneError(message);
        toast.error(message);
        return;
      }
    }

    const buildPassengers = (seats: string[]) =>
      seats.slice(0, pax).map((seatNumber, i) =>
        identityFromDraft(passengersDraft[i]!, seatNumber)
      );

    const returnUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/${locale}/manage`
        : undefined;

    const paymentPhone =
      checkoutMode === "book" && isMobileMoney
        ? normalizePhone(data.paymentPhone || customer.phone || "")
        : contactPhone;

    try {
      const response = await createItinerary.mutateAsync({
        channel: "online",
        mode: checkoutMode,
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
      });

      if (checkoutMode === "book" && !response.payment && !response.checkoutUrl) {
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
          `Itinerary ${response.itinerary.reference} created`
      );
      router.push(
        `/${locale}/manage?ref=${encodeURIComponent(response.itinerary.reference)}&contact=${encodeURIComponent(contactPhone)}`
      );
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
        {leg1?.origin} → {leg2?.destination} ·{" "}
        {formatXAF(selectedConnection.grandTotalMinor)}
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

          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border p-1">
            <button
              type="button"
              onClick={() => setCheckoutMode("book")}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-semibold",
                checkoutMode === "book"
                  ? "bg-primary-500 text-white"
                  : "text-muted-foreground"
              )}
            >
              {t("modePayNow")}
            </button>
            <button
              type="button"
              onClick={() => setCheckoutMode("reserve")}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-semibold",
                checkoutMode === "reserve"
                  ? "bg-primary-500 text-white"
                  : "text-muted-foreground"
              )}
            >
              {t("modeHold")}
            </button>
          </div>

          {checkoutMode === "reserve" ? (
            <p className="text-sm text-muted-foreground">{t("reserveNotice")}</p>
          ) : (
            <>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {t("paymentTitle")}
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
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
                        className={cn(
                          "relative flex min-h-[96px] flex-col items-start justify-between rounded-md border p-3 text-left transition-colors",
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
                                width={40}
                                height={18}
                                className="h-4 w-auto object-contain"
                              />
                            ))}
                          </div>
                          {active ? (
                            <CheckCircle
                              size={16}
                              weight="fill"
                              className="shrink-0 text-primary-600"
                            />
                          ) : null}
                        </div>
                        <div className="mt-2">
                          <div className="text-xs font-medium text-foreground">
                            {opt.title}
                          </div>
                          <div className="mt-0.5 text-[11px] text-muted-foreground">
                            {opt.desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {isMobileMoney ? (
                <FormField
                  control={control}
                  name="paymentPhone"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <FormLabel required>
                          {paymentProvider === "orange_money"
                            ? "Orange Money phone number"
                            : "MTN MoMo phone number"}
                        </FormLabel>
                        <button
                          type="button"
                          onClick={() => {
                            setValue("paymentPhone", customer?.phone ?? "");
                            setPaymentPhoneError(null);
                          }}
                          className="text-xs font-medium text-primary-600 hover:underline"
                        >
                          Use booking contact number
                        </button>
                      </div>
                      <FormControl>
                        <CheckoutPhoneField
                          id="connectionPaymentPhone"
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
                          Approve the USSD prompt on this number to confirm.
                        </FormDescription>
                      )}
                    </FormItem>
                  )}
                />
              ) : null}
            </>
          )}

          <Button
            type="submit"
            className="w-full"
            loading={createItinerary.isPending}
          >
            {checkoutMode === "book"
              ? t("payNow", {
                  amount: formatXAF(selectedConnection.grandTotalMinor),
                })
              : t("holdNow", {
                  amount: formatXAF(selectedConnection.grandTotalMinor),
                })}
          </Button>
        </form>
      </Form>
    </main>
  );
}
