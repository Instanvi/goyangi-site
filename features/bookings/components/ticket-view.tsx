"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import {
  CheckCircle,
  ClockCountdown,
  DownloadSimple,
  WhatsappLogo,
  CalendarPlus,
} from "@phosphor-icons/react";
import { PAYMENT_POLL_MS } from "@/features/bookings/constants";
import { BrandMark } from "@/components/brand/BrandMark";
import { CountdownPill } from "@/components/checkout/CountdownPill";
import { BookingKindBadge } from "@/features/bookings/components/booking-kind-badge";
import { ReturnTripPrompt } from "@/features/bookings/components/return-trip-prompt";
import {
  isAwaitingPayment,
  isFeeUnpaidReservation,
  resolveBookingKind,
} from "@/features/bookings/lib/kind";
import {
  PaymentProgress,
  resolvePaymentProgressPhase,
} from "@/features/bookings/components/payment-progress";
import { lookupOnlineBooking } from "@/lib/api/trips";
import { useBookingStore } from "@/store/booking";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { ChosenStops } from "@/components/seat-map/ChosenStops";
import { formatDate, formatTime, formatXAF } from "@/lib/utils";

export default function TicketPage() {
  const t = useTranslations("ticket");
  const locale = useLocale();
  const prefersReducedMotion = useReducedMotion();
  const latestResponse = useBookingStore((s) => s.latestBookingResponse);
  const selectedTrip = useBookingStore((s) => s.selectedTrip);
  const setLatestBookingResponse = useBookingStore(
    (s) => s.setLatestBookingResponse
  );
  const booking = latestResponse?.booking ?? null;
  const contact =
    booking?.customer?.phone || booking?.customer?.email || undefined;
  const isReservation = booking
    ? resolveBookingKind(booking) === "reservation"
    : false;
  const isAwaiting = booking ? isAwaitingPayment(booking) : false;
  const isFeeUnpaid = booking ? isFeeUnpaidReservation(booking) : false;
  const paymentWindowIso =
    booking?.paymentWindowExpiresAt ??
    (isAwaiting ? booking?.expiresAt ?? null : null);

  const { data: polledBooking } = useQuery({
    queryKey: ["ticket-status", booking?.reference, contact],
    queryFn: () => lookupOnlineBooking(booking!.reference, contact),
    enabled: Boolean(
      booking &&
        (booking.status === "pending" ||
          latestResponse?.payment?.status === "pending")
    ),
    refetchInterval: PAYMENT_POLL_MS,
    retry: false,
  });

  // Sync polled booking status inside useEffect (never mutate store during render).
  useEffect(() => {
    if (!booking || !polledBooking) return;
    const statusChanged = polledBooking.status !== booking.status;
    const polledPayment = polledBooking.payments?.[0] ?? null;
    const paymentChanged =
      polledPayment &&
      polledPayment.status !== latestResponse?.payment?.status;
    if (!statusChanged && !paymentChanged) return;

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
            purpose: polledPayment.purpose ?? null,
          }
        : latestResponse?.payment ?? null,
      checkoutUrl: latestResponse?.checkoutUrl ?? null,
      instructions:
        polledBooking.status === "confirmed"
          ? null
          : latestResponse?.instructions ?? null,
    });
  }, [booking, polledBooking, latestResponse, setLatestBookingResponse]);

  if (!booking) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <BrandMark className="mx-auto h-12 w-12" />
        <h1 className="mt-4 font-heading text-2xl font-medium text-foreground">
          {t("noTicketTitle")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("noTicketBody")}
        </p>
        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href={`/${locale}/manage`}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-border px-6 text-sm font-medium text-foreground"
          >
            {t("myTrips")}
          </Link>
          <Link
            href={`/${locale}`}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-primary-500 px-6 text-sm font-medium text-white"
          >
            {t("bookAnother")}
          </Link>
        </div>
      </main>
    );
  }

  const firstTicket = booking.tickets[0];
  const seatsList = booking.tickets.map((tk) => tk.seatNumber).join(", ");
  const ticketQrLines = booking.tickets
    .map(
      (tk) =>
        `Seat ${tk.seatNumber}${tk.passengerName ? ` (${tk.passengerName})` : ""}: ${tk.qrCode}`
    )
    .join("\n");
  const customerName = booking.customer
    ? `${booking.customer.firstName} ${booking.customer.lastName}`
    : firstTicket?.passengerName ?? t("passenger");
  // Core names the bus's whole route; the passenger may ride only part of it.
  const chosenTrip =
    selectedTrip && selectedTrip.id === firstTicket?.tripId
      ? selectedTrip
      : null;
  const ride =
    firstTicket?.boarding && firstTicket.alighting
      ? {
          originName: firstTicket.boarding.name,
          originCity: firstTicket.boarding.city,
          destinationName: firstTicket.alighting.name,
          destinationCity: firstTicket.alighting.city,
          departureAt: firstTicket.boarding.at ?? firstTicket.departureAt,
          estimatedArrivalAt: firstTicket.alighting.at ?? "",
          intermediateStopsCount: 0,
        }
      : chosenTrip;
  const departureAt =
    ride?.departureAt ?? firstTicket?.departureAt ?? booking.createdAt;
  const fullRouteName = firstTicket?.routeName ?? "";
  const originLabel = ride?.originCity ?? fullRouteName;
  const destinationLabel = ride?.destinationCity ?? "";
  const routeName = destinationLabel
    ? `${originLabel} → ${destinationLabel}`
    : originLabel;
  const ticketStatusLabel = (status: string) =>
    ({
      valid: t("statusValid"),
      checked_in: t("statusUsed"),
      cancelled: t("statusCancelled"),
      refunded: t("statusRefunded"),
    })[status] ?? status;

  const handleDownloadCalendar = () => {
    const start = new Date(departureAt)
      .toISOString()
      .replace(/[-:]|\.\d{3}/g, "");
    const description = [
      `Booking ${booking.reference}`,
      `Seats: ${seatsList}`,
      ticketQrLines,
    ].join(" | ");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      `SUMMARY:Goyanki Bus: ${routeName}`,
      `DTSTART:${start}`,
      `DESCRIPTION:${description.replace(/\n/g, "\\n")}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `goyangi-${booking.reference}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const whatsappText = encodeURIComponent(
    [
      `Goyanki E-Ticket (${booking.reference})`,
      `Route: ${routeName}`,
      ride?.originName
        ? `Board at: ${ride.originName}`
        : "",
      ride?.destinationName
        ? `Drop off at: ${ride.destinationName}`
        : "",
      `Departure: ${formatDate(departureAt, locale)} at ${formatTime(departureAt, locale)}`,
      `Seats: ${seatsList}`,
      "",
      "Ticket QR codes:",
      ticketQrLines,
    ]
      .filter(Boolean)
      .join("\n")
  );

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <BookingStepper
        currentStep={5}
        tripId={selectedTrip?.id ?? booking.tickets[0]?.tripId}
        canReachSeats={Boolean(selectedTrip?.id)}
        canReachPassengers={Boolean(selectedTrip?.id)}
        canReachCheckout={Boolean(selectedTrip?.id)}
        canReachTicket
      />

      {/* Success / Pending Header */}
      <div className="mb-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
          {booking.status === "pending" ? (
            <ClockCountdown size={34} weight="fill" />
          ) : (
            <CheckCircle size={34} weight="fill" />
          )}
        </div>
        <h1 className="mt-3 font-heading text-2xl font-medium text-foreground sm:text-3xl">
          {booking.status === "confirmed"
            ? t("successTitle")
            : isAwaiting
              ? t("awaitingPaymentTitle")
              : isFeeUnpaid
                ? t("holdFeeUnpaidTitle")
                : t("holdTitle")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {booking.status === "confirmed"
            ? t("successSubtitle")
            : isAwaiting
              ? t("awaitingPaymentSubtitle")
              : isFeeUnpaid
                ? t("holdFeeUnpaidSubtitle")
                : t("holdSubtitle")}
        </p>
        {isAwaiting && paymentWindowIso ? (
          <div className="mt-2">
            <CountdownPill
              expiresAt={paymentWindowIso}
              label={(time) => t("paymentWindowEnds", { time })}
              expiredLabel={t("paymentWindowExpired")}
              className="rounded-full px-3 py-1 text-xs"
            />
          </div>
        ) : null}
      </div>

      <ReturnTripPrompt className="mb-5" />

      <PaymentProgress
        className="mb-6"
        phase={resolvePaymentProgressPhase({
          bookingStatus: booking.status,
          paymentStatus: latestResponse?.payment?.status ?? null,
          reservationActive: Boolean(booking.reservationActive),
          reserveMode: isReservation,
        })}
        reserveMode={isReservation}
        failureReason={latestResponse?.payment?.failureReason ?? null}
      />

      {/* Ticket Card with Motion Reveal */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="overflow-hidden rounded-[5px] border border-border bg-card shadow-sm"
      >
        {/* Top Brand Strip */}
        <div className="flex items-center justify-between bg-primary-500 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <BrandMark onBrand className="h-7 w-7" />
            <span className="font-heading text-lg font-medium">Goyanki</span>
            <BookingKindBadge
              kind={isReservation ? "reservation" : "booking"}
              label={isReservation ? t("kindReservation") : t("kindBooking")}
              onDark
            />
          </div>
          <div className="text-right">
            <div className="text-[11px] uppercase tracking-wider text-primary-100">
              {isReservation ? t("reservationCode") : t("bookingCode")}
            </div>
            <div className="tabular-nums font-heading text-lg font-medium">
              {booking.reference}
            </div>
          </div>
        </div>

        {/* Route & Primary QR */}
        <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="space-y-4">
            <div>
              <div className="font-heading text-xl font-medium text-foreground">
                {routeName}
              </div>
              {firstTicket?.routeCode && (
                <div className="text-xs text-muted-foreground">
                  {t("route")} {firstTicket.routeCode}
                </div>
              )}
            </div>

            {ride && (
              <ChosenStops trip={ride} compact className="mt-0" />
            )}

            <div className="grid grid-cols-2 gap-3 border-t border-dashed border-border pt-4 text-sm">
              <div>
                <div className="text-xs text-muted-foreground">{t("departure")}</div>
                <div className="tabular-nums font-medium text-foreground">
                  {formatDate(departureAt, locale)} · {formatTime(departureAt, locale)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">{t("seats")}</div>
                <div className="tabular-nums font-medium text-primary-600 dark:text-primary-400">
                  {seatsList}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">{t("passenger")}</div>
                <div className="font-medium text-foreground">{customerName}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">
                  {booking.status === "confirmed" ? t("paid") : t("amount")}
                </div>
                <div
                  className={`tabular-nums font-medium ${
                    booking.status === "confirmed"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-700 dark:text-amber-400"
                  }`}
                >
                  {formatXAF(booking.totalMinor, locale)}
                </div>
                {(booking.bookingFeeMinor ?? 0) > 0 ? (
                  <div className="tabular-nums text-[11px] text-muted-foreground">
                    {t("inclFee", {
                      fee: formatXAF(booking.bookingFeeMinor!, locale),
                    })}
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="order-first flex flex-col items-center justify-center rounded-2xl border border-border bg-white p-4 sm:order-none">
            {booking.status === "confirmed" ? (
              <>
                <QRCodeSVG
                  value={firstTicket?.qrCode ?? booking.reference}
                  size={168}
                  level="M"
                />
                <span className="tabular-nums mt-2 text-[11px] font-medium text-neutral-700">
                  {firstTicket?.qrCode ?? booking.reference}
                </span>
                {booking.tickets.length > 1 && firstTicket ? (
                  <span className="mt-1 text-xs font-medium text-neutral-900">
                    {t("seat", { seat: firstTicket.seatNumber })} ·{" "}
                    {firstTicket.passengerName}
                  </span>
                ) : null}
              </>
            ) : (
              <div className="flex h-[140px] w-[140px] flex-col items-center justify-center rounded-xl bg-amber-50 px-3 text-center text-xs font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                {t("qrAfterPayment")}
              </div>
            )}
          </div>
        </div>

        {/* Individual per-seat tickets — QR only after booking is confirmed */}
        {booking.tickets.length > 1 && (
          <div className="border-t border-border bg-muted/40 px-6 py-5">
            <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("passengerTickets", { count: booking.tickets.length })}
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {booking.tickets.map((tk) => (
                <div
                  key={tk.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 text-xs shadow-2xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-medium text-foreground">
                        {tk.passengerName}
                      </span>
                    </div>
                    <div className="tabular-nums font-medium text-primary-600 dark:text-primary-400">
                      {t("seat", { seat: tk.seatNumber })}
                    </div>
                    {tk.passengerPhone && (
                      <div className="tabular-nums text-muted-foreground">
                        {tk.passengerPhone}
                      </div>
                    )}
                    {booking.status === "confirmed" ? (
                      <div className="tabular-nums font-mono text-[11px] text-muted-foreground">
                        {tk.qrCode}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 flex-col items-center gap-1.5 rounded-lg border border-border bg-white p-2">
                    {booking.status === "confirmed" ? (
                      <QRCodeSVG value={tk.qrCode} size={96} level="M" />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded bg-amber-50 text-center text-[10px] font-medium text-amber-800">
                        {t("qrAfterPay")}
                      </div>
                    )}
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium capitalize ${
                        booking.status === "confirmed"
                          ? "bg-emerald-50 text-emerald-700"
                          : booking.status === "pending"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-red-50 text-red-700"
                      }`}
                    >
                      {booking.status === "pending"
                        ? isAwaiting
                          ? t("awaitingPaymentTitle")
                          : t("kindReservation")
                        : ticketStatusLabel(tk.status)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {/* Action Buttons */}
      <div className="no-print mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-medium text-white hover:bg-primary-600"
        >
          <DownloadSimple size={18} weight="bold" />
          <span>{t("download")}</span>
        </button>

        <a
          href={`https://wa.me/?text=${whatsappText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 text-sm font-medium text-white hover:bg-[#15803D]"
        >
          <WhatsappLogo size={18} weight="fill" />
          <span>{t("shareWhatsapp")}</span>
        </a>

        <button
          type="button"
          onClick={handleDownloadCalendar}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
        >
          <CalendarPlus size={18} weight="bold" />
          <span>{t("addToCalendar")}</span>
        </button>
      </div>

      <div className="no-print mt-6 flex flex-wrap justify-center gap-4 text-sm">
        <Link
          href={`/${locale}/account`}
          className="font-medium text-primary-600 hover:underline dark:text-primary-400"
        >
          {t("manageBooking")}
        </Link>
        <span className="text-muted-foreground">·</span>
        <Link
          href={`/${locale}`}
          className="font-medium text-muted-foreground hover:text-foreground"
        >
          {t("bookAnother")}
        </Link>
      </div>
    </main>
  );
}
