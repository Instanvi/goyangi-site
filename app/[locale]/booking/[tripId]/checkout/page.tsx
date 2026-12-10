"use client";

import { use, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ClockCountdown,
  Lock,
  ShieldCheck,
  QrCode,
  Headset,
  WarningCircle,
} from "@phosphor-icons/react";
import { createOnlineBooking, getTripById } from "@/lib/api/trips";
import { useBookingStore } from "@/store/booking";
import { BookingStepper } from "@/components/checkout/BookingStepper";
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
  isValidCameroonPhone,
} from "@/lib/utils";

const SERVICE_FEE_PER_PAX_MINOR = 300;

const checkoutSchema = z.object({
  firstName: z.string().min(2, "Please enter first name"),
  lastName: z.string().min(2, "Please enter last name"),
  phone: z
    .string()
    .refine(isValidCameroonPhone, "Enter a valid Cameroon number (+237 6XX XXX XXX)"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  gender: z.enum(["", "male", "female", "other"]).optional(),
  idDocType: z.enum(["", "national_id", "passport", "driver_license"]).optional(),
  idDocNumber: z.string().optional(),
  luggageCount: z.number().int().min(0).max(5),
  notes: z.string().max(300).optional(),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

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
    holdExpiresAt,
    idempotencyKey,
    customer,
    paymentMethod,
    paymentProvider,
    setSelectedTrip,
    setCustomer,
    setPaymentSelection,
    setLatestBookingResponse,
    startHoldTimer,
  } = useBookingStore();

  const [secondsLeft, setSecondsLeft] = useState<number>(900);
  const [submitting, setSubmitting] = useState(false);

  // Hydrate trip if user refreshed directly on checkout
  useEffect(() => {
    if (!selectedTrip) {
      getTripById(tripId).then((trip) => {
        if (trip) setSelectedTrip(trip, 1);
      });
    }
    if (!holdExpiresAt) {
      startHoldTimer(15);
    }
  }, [
    selectedTrip,
    tripId,
    holdExpiresAt,
    setSelectedTrip,
    startHoldTimer,
  ]);

  // Countdown timer
  useEffect(() => {
    const update = () => {
      if (!holdExpiresAt) return;
      const diff = Math.max(0, Math.floor((holdExpiresAt - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [holdExpiresAt]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      firstName: customer?.firstName ?? "",
      lastName: customer?.lastName ?? "",
      phone: customer?.phone ?? "+237 6",
      email: customer?.email ?? "",
      gender: "",
      idDocType: "",
      idDocNumber: "",
      luggageCount: 0,
      notes: "",
    },
  });

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const isExpired = secondsLeft === 0;
  const isLowTime = secondsLeft > 0 && secondsLeft < 180;

  const seatsToUse = selectedSeats.length > 0 ? selectedSeats : ["2A"];
  const unitPriceMinor = selectedTrip?.priceMinor ?? 5000;
  const subtotalMinor = unitPriceMinor * seatsToUse.length;
  const serviceFeeMinor = SERVICE_FEE_PER_PAX_MINOR * seatsToUse.length;
  const totalMinor = subtotalMinor + serviceFeeMinor;

  const onSubmit = async (data: CheckoutFormValues) => {
    if (!selectedTrip || isExpired) return;
    setSubmitting(true);
    try {
      const customerPayload = {
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        phone: data.phone.trim(),
        email: data.email?.trim() || undefined,
        nationality: "CM",
        preferredLanguage: (locale === "fr" ? "fr" : "en") as "en" | "fr",
      };
      setCustomer(customerPayload);

      const passengersPayload = seatsToUse.map((seatNumber, idx) => ({
        firstName: data.firstName.trim(),
        lastName:
          idx === 0
            ? data.lastName.trim()
            : `${data.lastName.trim()} (${idx + 1})`,
        seatNumber,
        phone: data.phone.trim(),
        gender: (data.gender || undefined) as PassengerGender | undefined,
        idDocType: (data.idDocType || undefined) as IdDocType | undefined,
        idDocNumber: data.idDocNumber?.trim() || undefined,
        luggageCount: idx === 0 ? data.luggageCount : 0,
      }));

      const response = await createOnlineBooking({
        tripId: selectedTrip.id,
        organizationId: selectedTrip.organizationId,
        channel: "online",
        customer: customerPayload,
        passengers: passengersPayload,
        payment: {
          method: paymentMethod,
          provider: paymentProvider,
          phoneNumber:
            paymentMethod === "mobile_money" ? data.phone.trim() : undefined,
          autoConfirm: true,
        },
        holdMinutes: 15,
        idempotencyKey: idempotencyKey ?? generateIdempotencyKey(),
        notes: data.notes?.trim() || undefined,
      });

      setLatestBookingResponse(response);
      toast.success("Payment confirmed! Your QR ticket is ready.");
      router.push(`/${locale}/booking/${selectedTrip.id}/ticket`);
    } catch {
      toast.error("Payment could not be completed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const paymentOptions: {
    key: string;
    method: PaymentMethod;
    provider: PaymentProvider;
    title: string;
    desc: string;
    logoSrc: string;
    logoAlt: string;
  }[] = [
    {
      key: "mtn_momo",
      method: "mobile_money",
      provider: "mtn_momo",
      title: t("mtnMomo"),
      desc: t("mtnDesc"),
      logoSrc: "/images/payments/mtn.png",
      logoAlt: "MTN Mobile Money",
    },
    {
      key: "orange_money",
      method: "mobile_money",
      provider: "orange_money",
      title: t("orangeMoney"),
      desc: t("orangeDesc"),
      logoSrc: "/images/payments/orange.png",
      logoAlt: "Orange Money",
    },
    {
      key: "stripe",
      method: "card",
      provider: "stripe",
      title: t("card"),
      desc: t("cardDesc"),
      logoSrc: "/images/payments/visa.png",
      logoAlt: "Visa and Mastercard",
    },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:pb-16 lg:px-8">
      <BookingStepper currentStep={3} />

      {/* Seat Hold Timer Banner */}
      <div
        role="status"
        className={cn(
          "mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold",
          isExpired
            ? "border-red-300 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
            : isLowTime
            ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
            : "border-primary-200 bg-primary-50 text-primary-700 dark:border-primary-900 dark:bg-primary-950/50 dark:text-primary-300"
        )}
      >
        <span className="inline-flex items-center gap-2">
          {isExpired ? (
            <WarningCircle size={20} weight="fill" />
          ) : (
            <ClockCountdown size={20} weight="duotone" />
          )}
          <span className="tabular-nums">
            {isExpired
              ? t("holdExpiredTitle")
              : t("holdTimer", { time: `${mins}:${secs}` })}
          </span>
        </span>

        {isExpired && (
          <button
            type="button"
            onClick={() => router.push(`/${locale}/booking/${tripId}/seats`)}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
          >
            {t("holdExpiredCta")}
          </button>
        )}
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]"
      >
        {/* Left: Passenger + Payment */}
        <div className="space-y-6">
          {/* Passenger Form */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <h1 className="font-heading text-xl font-bold text-foreground">
              {t("passengerTitle")}
            </h1>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="firstName"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  First name *
                </label>
                <input
                  id="firstName"
                  type="text"
                  autoComplete="given-name"
                  placeholder="e.g. Jean-Paul"
                  {...register("firstName")}
                  className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
                />
                {errors.firstName && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.firstName.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="lastName"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  Last name *
                </label>
                <input
                  id="lastName"
                  type="text"
                  autoComplete="family-name"
                  placeholder="e.g. Kamdem"
                  {...register("lastName")}
                  className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
                />
                {errors.lastName && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.lastName.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  {t("phone")} *
                </label>
                <input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  {...register("phone")}
                  className="tabular-nums min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
                />
                <p className="mt-1 text-xs text-muted-foreground">{t("phoneHint")}</p>
                {errors.phone && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  {t("email")}
                </label>
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder={t("emailPlaceholder")}
                  {...register("email")}
                  className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
                />
                {errors.email && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="idDocType"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  ID document type (optional)
                </label>
                <select
                  id="idDocType"
                  {...register("idDocType")}
                  className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
                >
                  <option value="">Select document</option>
                  <option value="national_id">National ID (CNI)</option>
                  <option value="passport">Passport</option>
                  <option value="driver_license">Driver&apos;s license</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="idDocNumber"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  {t("idNumber")}
                </label>
                <input
                  id="idDocNumber"
                  type="text"
                  placeholder={t("idPlaceholder")}
                  {...register("idDocNumber")}
                  className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
                />
              </div>

              <div>
                <label
                  htmlFor="gender"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  Gender (optional)
                </label>
                <select
                  id="gender"
                  {...register("gender")}
                  className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
                >
                  <option value="">Prefer not to say</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="luggageCount"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  Extra luggage bags (0 to 5)
                </label>
                <input
                  id="luggageCount"
                  type="number"
                  min={0}
                  max={5}
                  inputMode="numeric"
                  {...register("luggageCount", { valueAsNumber: true })}
                  className="tabular-nums min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="notes"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  Trip notes (optional)
                </label>
                <input
                  id="notes"
                  type="text"
                  placeholder="Any special request for boarding"
                  {...register("notes")}
                  className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
                />
              </div>
            </div>
          </section>

          {/* Payment Tiles */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
            <h2 className="font-heading text-xl font-bold text-foreground">
              {t("paymentTitle")}
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {paymentOptions.map((opt) => {
                const active =
                  paymentMethod === opt.method && paymentProvider === opt.provider;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setPaymentSelection(opt.method, opt.provider)}
                    aria-pressed={active}
                    className={cn(
                      "flex min-h-[96px] flex-col items-start justify-between rounded-xl border-2 p-4 text-left transition-all",
                      active
                        ? "border-primary-500 bg-primary-50/70 dark:bg-primary-950/40"
                        : "border-border bg-background hover:border-primary-300"
                    )}
                  >
                    <Image
                      src={opt.logoSrc}
                      alt={opt.logoAlt}
                      width={52}
                      height={24}
                      className="h-6 w-auto object-contain"
                    />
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
          </section>
        </div>

        {/* Right: Price Breakdown & Pay CTA */}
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
                  Seats: {seatsToUse.join(", ")}
                </div>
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

            <button
              type="submit"
              disabled={submitting || isExpired}
              className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 text-base font-bold text-white shadow-sm transition-colors hover:bg-primary-600 disabled:opacity-50"
            >
              <Lock size={18} weight="bold" aria-hidden="true" />
              <span>
                {submitting
                  ? t("processing")
                  : t("payNow", { amount: formatXAF(totalMinor, locale) })}
              </span>
            </button>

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
      </form>
    </main>
  );
}
