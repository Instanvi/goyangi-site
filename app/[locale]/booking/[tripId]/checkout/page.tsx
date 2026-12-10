"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ClockCountdown,
  CreditCard,
  DeviceMobile,
  Lock,
  ShieldCheck,
  QrCode,
  Headset,
  WarningCircle,
} from "@phosphor-icons/react";
import { createBooking, getTripById } from "@/lib/api/trips";
import { useBookingStore } from "@/store/booking";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import type { PaymentMethod } from "@/lib/types";
import { cn, formatDate, formatXAF, isValidCameroonPhone } from "@/lib/utils";

const passengerSchema = z.object({
  fullName: z.string().min(2, "Please enter the passenger's full name"),
  phone: z
    .string()
    .refine(isValidCameroonPhone, "Enter a valid Cameroon number (+237 6XX XXX XXX)"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  idNumber: z.string().optional(),
});

type PassengerFormValues = z.infer<typeof passengerSchema>;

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
    passenger,
    paymentMethod,
    setSelectedTrip,
    setPassenger,
    setPaymentMethod,
    setLatestBooking,
    startHoldTimer,
  } = useBookingStore();

  const [secondsLeft, setSecondsLeft] = useState<number>(600);
  const [submitting, setSubmitting] = useState(false);

  // Hydrate trip if user refreshed directly on checkout
  useEffect(() => {
    if (!selectedTrip) {
      getTripById(tripId).then((trip) => {
        if (trip) setSelectedTrip(trip, 1);
      });
    }
    if (!holdExpiresAt) {
      startHoldTimer();
    }
  }, [selectedTrip, tripId, holdExpiresAt, setSelectedTrip, startHoldTimer]);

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
  } = useForm<PassengerFormValues>({
    resolver: zodResolver(passengerSchema),
    defaultValues: {
      fullName: passenger?.fullName ?? "",
      phone: passenger?.phone ?? "+237 6",
      email: passenger?.email ?? "",
      idNumber: passenger?.idNumber ?? "",
    },
  });

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const isExpired = secondsLeft === 0;
  const isLowTime = secondsLeft > 0 && secondsLeft < 120;

  const seatsToUse = selectedSeats.length > 0 ? selectedSeats : ["2A"];
  const totalAmount = (selectedTrip?.priceXAF ?? 5000) * seatsToUse.length;

  const onSubmit = async (data: PassengerFormValues) => {
    if (!selectedTrip || isExpired) return;
    setSubmitting(true);
    try {
      setPassenger(data);
      const booking = await createBooking({
        trip: selectedTrip,
        seats: seatsToUse,
        passenger: data,
        paymentMethod,
      });
      setLatestBooking(booking);
      toast.success("Payment confirmed! Your QR ticket is ready.");
      router.push(`/${locale}/booking/${selectedTrip.id}/ticket`);
    } catch {
      toast.error("Payment could not be completed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const paymentOptions: {
    id: PaymentMethod;
    title: string;
    desc: string;
    badge: string;
    badgeColor: string;
    icon: React.ComponentType<{ size?: number; weight?: "regular" | "duotone" | "fill" }>;
  }[] = [
    {
      id: "mtn_momo",
      title: t("mtnMomo"),
      desc: t("mtnDesc"),
      badge: "MTN",
      badgeColor: "bg-[#FFCC00] text-neutral-950",
      icon: DeviceMobile,
    },
    {
      id: "orange_money",
      title: t("orangeMoney"),
      desc: t("orangeDesc"),
      badge: "OM",
      badgeColor: "bg-[#FF6600] text-white",
      icon: DeviceMobile,
    },
    {
      id: "card",
      title: t("card"),
      desc: t("cardDesc"),
      badge: "CARD",
      badgeColor: "bg-neutral-800 text-white",
      icon: CreditCard,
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
              <div className="sm:col-span-2">
                <label
                  htmlFor="fullName"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  {t("fullName")} *
                </label>
                <input
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder={t("fullNamePlaceholder")}
                  {...register("fullName")}
                  className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors.fullName.message}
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

              <div className="sm:col-span-2">
                <label
                  htmlFor="idNumber"
                  className="mb-1.5 block text-sm font-semibold text-foreground"
                >
                  {t("idNumber")}
                </label>
                <input
                  id="idNumber"
                  type="text"
                  placeholder={t("idPlaceholder")}
                  {...register("idNumber")}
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
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    aria-pressed={active}
                    className={cn(
                      "flex min-h-[92px] flex-col items-start justify-between rounded-2xl border-2 p-4 text-left transition-all",
                      active
                        ? "border-primary-500 bg-primary-50/70 dark:bg-primary-950/40"
                        : "border-border bg-background hover:border-primary-300"
                    )}
                  >
                    <span
                      className={cn(
                        "rounded-md px-2 py-0.5 text-[11px] font-extrabold",
                        opt.badgeColor
                      )}
                    >
                      {opt.badge}
                    </span>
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
                  {selectedTrip.fromCityName} → {selectedTrip.toCityName}
                </div>
                <div className="mt-0.5 text-muted-foreground">
                  {selectedTrip.operator.name} · {formatDate(selectedTrip.date, locale)}{" "}
                  · {selectedTrip.departureTime}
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
                  {formatXAF(totalAmount, locale)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("serviceFee")}</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {t("free")}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-3 text-base font-extrabold">
                <span>{t("totalToPay")}</span>
                <span className="tabular-nums text-primary-600 dark:text-primary-400">
                  {formatXAF(totalAmount, locale)}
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
                  : t("payNow", { amount: formatXAF(totalAmount, locale) })}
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
