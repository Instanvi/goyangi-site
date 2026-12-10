"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import {
  CheckCircle,
  DownloadSimple,
  WhatsappLogo,
  CalendarPlus,
  Bus,
} from "@phosphor-icons/react";
import { useBookingStore } from "@/store/booking";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { formatDate, formatXAF } from "@/lib/utils";

export default function TicketPage() {
  const t = useTranslations("ticket");
  const locale = useLocale();
  const prefersReducedMotion = useReducedMotion();
  const booking = useBookingStore((s) => s.latestBooking);

  if (!booking) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <Bus size={44} className="mx-auto text-muted-foreground" />
        <h1 className="mt-4 font-heading text-2xl font-bold text-foreground">
          No active ticket found
        </h1>
        <Link
          href={`/${locale}`}
          className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-primary-500 px-6 text-sm font-semibold text-white"
        >
          {t("bookAnother")}
        </Link>
      </main>
    );
  }

  const handleDownloadCalendar = () => {
    const start = booking.trip.date.replace(/-/g, "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      `SUMMARY:Bayline Bus: ${booking.trip.fromCityName} to ${booking.trip.toCityName}`,
      `DTSTART:${start}T${booking.trip.departureTime.replace(":", "")}00`,
      `LOCATION:${booking.trip.boardingPoint}`,
      `DESCRIPTION:Booking ${booking.code} | Operator: ${booking.trip.operator.name} | Seats: ${booking.seats.join(", ")}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bayline-${booking.code}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const whatsappText = encodeURIComponent(
    `Bayline E-Ticket (${booking.code})\nRoute: ${booking.trip.fromCityName} → ${booking.trip.toCityName}\nDate: ${booking.trip.date} at ${booking.trip.departureTime}\nOperator: ${booking.trip.operator.name}\nSeats: ${booking.seats.join(", ")}\nBoarding: ${booking.trip.boardingPoint}`
  );

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <BookingStepper currentStep={5} />

      {/* Success Header */}
      <div className="mb-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
          <CheckCircle size={34} weight="fill" />
        </div>
        <h1 className="mt-3 font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
          {t("successTitle")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("successSubtitle")}</p>
      </div>

      {/* Ticket Card with Motion Reveal */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="overflow-hidden rounded-3xl border border-border bg-card shadow-lg"
      >
        {/* Top Brand Strip */}
        <div className="flex items-center justify-between bg-primary-500 px-6 py-4 text-white">
          <div className="flex items-center gap-2">
            <Bus size={22} weight="fill" />
            <span className="font-heading text-lg font-extrabold">Bayline</span>
          </div>
          <div className="text-right">
            <div className="text-[11px] uppercase tracking-wider text-primary-100">
              {t("bookingCode")}
            </div>
            <div className="tabular-nums font-heading text-lg font-extrabold">
              {booking.code}
            </div>
          </div>
        </div>

        {/* Route & QR */}
        <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-muted-foreground">From</div>
                <div className="font-heading text-xl font-extrabold text-foreground">
                  {booking.trip.fromCityName}
                </div>
                <div className="text-xs text-muted-foreground">
                  {booking.trip.boardingPoint}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-muted-foreground">To</div>
                <div className="font-heading text-xl font-extrabold text-foreground">
                  {booking.trip.toCityName}
                </div>
                <div className="text-xs text-muted-foreground">
                  {booking.trip.dropoffPoint}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-dashed border-border pt-4 text-sm">
              <div>
                <div className="text-xs text-muted-foreground">{t("departure")}</div>
                <div className="tabular-nums font-bold text-foreground">
                  {formatDate(booking.trip.date, locale)} · {booking.trip.departureTime}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">{t("seats")}</div>
                <div className="tabular-nums font-bold text-primary-600 dark:text-primary-400">
                  {booking.seats.join(", ")} ({booking.trip.busClass})
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">{t("passenger")}</div>
                <div className="font-bold text-foreground">
                  {booking.passenger.fullName}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">{t("paid")}</div>
                <div className="tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                  {formatXAF(booking.totalPaidXAF, locale)}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-white p-4">
            <QRCodeSVG
              value={`BAYLINE|${booking.code}|${booking.trip.fromCityId}-${booking.trip.toCityId}|${booking.seats.join(",")}`}
              size={140}
              level="M"
            />
            <span className="mt-2 text-[11px] font-semibold text-neutral-600">
              Scan at boarding
            </span>
          </div>
        </div>
      </motion.div>

      {/* Action Buttons */}
      <div className="no-print mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-semibold text-white hover:bg-primary-600"
        >
          <DownloadSimple size={18} weight="bold" />
          <span>{t("download")}</span>
        </button>

        <a
          href={`https://wa.me/?text=${whatsappText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 text-sm font-semibold text-white hover:bg-[#15803D]"
        >
          <WhatsappLogo size={18} weight="fill" />
          <span>{t("shareWhatsapp")}</span>
        </a>

        <button
          type="button"
          onClick={handleDownloadCalendar}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted"
        >
          <CalendarPlus size={18} weight="bold" />
          <span>{t("addToCalendar")}</span>
        </button>
      </div>

      <div className="no-print mt-6 flex flex-wrap justify-center gap-4 text-sm">
        <Link
          href={`/${locale}/manage`}
          className="font-semibold text-primary-600 hover:underline dark:text-primary-400"
        >
          {t("manageBooking")}
        </Link>
        <span className="text-muted-foreground">·</span>
        <Link href={`/${locale}`} className="font-semibold text-muted-foreground hover:text-foreground">
          {t("bookAnother")}
        </Link>
      </div>
    </main>
  );
}
