"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  MagnifyingGlass,
  Ticket,
  CalendarBlank,
  XCircle,
  QrCode,
} from "@phosphor-icons/react";
import {
  cancelBooking,
  lookupBooking,
  rescheduleBooking,
} from "@/lib/api/trips";
import { useBookingStore } from "@/store/booking";
import type { Booking } from "@/lib/types";
import { addDaysISO, cn, formatDate, formatXAF } from "@/lib/utils";

export default function ManageBookingPage() {
  const t = useTranslations("manage");
  const locale = useLocale();
  const router = useRouter();
  const { savedBookings, setLatestBooking } = useBookingStore();

  const [code, setCode] = useState("BAY-8K4M2P");
  const [phone, setPhone] = useState("+237 677 123 456");
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [notFound, setNotFound] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNotFound(false);
    try {
      // Check persisted store first, then API layer
      const normCode = code.trim().toUpperCase();
      const fromStore = savedBookings.find(
        (b) => b.code.toUpperCase() === normCode
      );
      const found = fromStore ?? (await lookupBooking(code, phone));
      if (!found) {
        setBooking(null);
        setNotFound(true);
      } else {
        setBooking(found);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReschedule = async () => {
    if (!booking) return;
    const nextDay = addDaysISO(booking.trip.date, 1);
    const updated =
      (await rescheduleBooking(booking.code, nextDay)) ?? {
        ...booking,
        trip: { ...booking.trip, date: nextDay },
      };
    setBooking(updated);
    setLatestBooking(updated);
    toast.success(t("rescheduleSuccess", { date: formatDate(nextDay, locale) }));
  };

  const handleCancel = async () => {
    if (!booking) return;
    const updated =
      (await cancelBooking(booking.code)) ?? {
        ...booking,
        status: "cancelled" as const,
      };
    setBooking(updated);
    setLatestBooking(updated);
    toast.info(t("cancelConfirm"));
  };

  const handleViewTicket = (b: Booking) => {
    setLatestBooking(b);
    router.push(`/${locale}/booking/${b.trip.id}/ticket`);
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      {/* Lookup Form */}
      <form
        onSubmit={handleLookup}
        className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="bookingCode"
              className="mb-1.5 block text-sm font-semibold text-foreground"
            >
              {t("codeLabel")}
            </label>
            <input
              id="bookingCode"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t("codePlaceholder")}
              required
              className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base uppercase text-foreground outline-none focus:border-primary-500"
            />
          </div>

          <div>
            <label
              htmlFor="bookingPhone"
              className="mb-1.5 block text-sm font-semibold text-foreground"
            >
              {t("phoneLabel")}
            </label>
            <input
              id="bookingPhone"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="tabular-nums min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <span className="text-xs text-muted-foreground">{t("demoHint")}</span>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-6 text-sm font-semibold text-white hover:bg-primary-600 sm:w-auto"
          >
            <MagnifyingGlass size={18} weight="bold" />
            <span>{t("lookupCta")}</span>
          </button>
        </div>
      </form>

      {notFound && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {t("notFound")}
        </div>
      )}

      {/* Found Booking Card */}
      {booking && (
        <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <Ticket size={22} weight="duotone" className="text-primary-500" />
              <span className="tabular-nums font-heading text-lg font-extrabold text-foreground">
                {booking.code}
              </span>
            </div>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-bold",
                booking.status === "confirmed"
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
              )}
            >
              {booking.status === "confirmed"
                ? t("statusConfirmed")
                : t("statusCancelled")}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <div className="text-xs text-muted-foreground">Route</div>
              <div className="font-bold text-foreground">
                {booking.trip.fromCityName} → {booking.trip.toCityName}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Departure</div>
              <div className="tabular-nums font-bold text-foreground">
                {formatDate(booking.trip.date, locale)} · {booking.trip.departureTime}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Passenger & Seats</div>
              <div className="font-bold text-foreground">
                {booking.passenger.fullName} · Seats {booking.seats.join(", ")}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Total Paid</div>
              <div className="tabular-nums font-bold text-primary-600 dark:text-primary-400">
                {formatXAF(booking.totalPaidXAF, locale)}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => handleViewTicket(booking)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-semibold text-white hover:bg-primary-600"
            >
              <QrCode size={16} weight="bold" />
              {t("viewTicket")}
            </button>

            {booking.status === "confirmed" && (
              <>
                <button
                  type="button"
                  onClick={handleReschedule}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground hover:bg-muted"
                >
                  <CalendarBlank size={16} />
                  {t("reschedule")} (+1 day)
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                >
                  <XCircle size={16} />
                  {t("cancel")}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Recent Bookings from Session */}
      {savedBookings.length > 0 && (
        <section id="recent" className="mt-10">
          <h2 className="font-heading text-lg font-bold text-foreground">
            Your recent bookings
          </h2>
          <div className="mt-3 space-y-3">
            {savedBookings.map((b) => (
              <div
                key={b.code}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4"
              >
                <div>
                  <div className="tabular-nums text-sm font-bold text-foreground">
                    {b.code} · {b.trip.fromCityName} → {b.trip.toCityName}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(b.trip.date, locale)} · {b.trip.departureTime} · Seats{" "}
                    {b.seats.join(", ")}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleViewTicket(b)}
                  className="min-h-[40px] rounded-xl border border-border px-3.5 text-xs font-semibold text-primary-600 hover:bg-primary-50 dark:text-primary-400"
                >
                  {t("viewTicket")}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
