"use client";

import { useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import {
  PaymentProgress,
  resolvePaymentProgressPhase,
} from "@/features/bookings/components/payment-progress";
import { ReturnTripPrompt } from "@/features/bookings/components/return-trip-prompt";
import { ThermalReceipt } from "@/features/bookings/components/thermal-receipt";
import { TicketActions } from "@/features/bookings/components/ticket-actions";
import { TicketEmptyState } from "@/features/bookings/components/ticket-empty-state";
import { TicketStatusHeader } from "@/features/bookings/components/ticket-status-header";
import { useTicketBooking } from "@/features/bookings/hooks/use-ticket-booking";
import {
  isAwaitingPayment,
  isFeeUnpaidReservation,
  resolveBookingKind,
} from "@/features/bookings/lib/kind";
import {
  buildTicketSummary,
  buildWhatsAppTicketText,
  ticketStatusLabel,
} from "@/features/bookings/lib/ticket-summary";
import { formatDate, formatTime, formatXAF } from "@/lib/utils";

export default function TicketPage() {
  const t = useTranslations("ticket");
  const locale = useLocale();
  const prefersReducedMotion = useReducedMotion();
  const receiptRef = useRef<HTMLElement>(null);
  const { hydrated, latestResponse, selectedTrip, booking } = useTicketBooking();

  if (!hydrated) {
    return <main aria-busy="true" className="min-h-[40vh] w-full" />;
  }

  if (!booking) {
    return <TicketEmptyState />;
  }

  const isReservation = resolveBookingKind(booking) === "reservation";
  const isAwaiting = isAwaitingPayment(booking);
  const isFeeUnpaid = isFeeUnpaidReservation(booking);
  const paymentWindowIso =
    booking.paymentWindowExpiresAt ??
    (isAwaiting ? booking.expiresAt ?? null : null);
  const summary = buildTicketSummary(booking, selectedTrip, t("passenger"));
  const whatsappText = buildWhatsAppTicketText({
    reference: booking.reference,
    routeName: summary.routeName,
    boardName: summary.boardName,
    dropName: summary.dropName,
    departureAt: summary.departureAt,
    seatsList: summary.seatsList,
    ticketQrLines: summary.ticketQrLines,
    locale,
  });

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <div className="no-print">
        <BookingStepper
          currentStep={5}
          tripId={selectedTrip?.id ?? booking.tickets[0]?.tripId}
          canReachSeats={Boolean(selectedTrip?.id)}
          canReachPassengers={Boolean(selectedTrip?.id)}
          canReachCheckout={Boolean(selectedTrip?.id)}
          canReachTicket
        />
        <TicketStatusHeader
          booking={booking}
          isAwaiting={isAwaiting}
          isFeeUnpaid={isFeeUnpaid}
          paymentWindowIso={paymentWindowIso}
        />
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
      </div>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <ThermalReceipt
          ref={receiptRef}
          brand="Goyanki"
          kindLabel={isReservation ? t("kindReservation") : t("kindBooking")}
          codeLabel={isReservation ? t("reservationCode") : t("bookingCode")}
          reference={booking.reference}
          routeName={summary.routeName}
          routeCode={summary.firstTicket?.routeCode}
          boardLabel={t("boarding")}
          boardValue={summary.boardName}
          dropLabel={t("dropoff")}
          dropValue={summary.dropName}
          departureLabel={t("departure")}
          departureValue={`${formatDate(summary.departureAt, locale)} · ${formatTime(
            summary.departureAt,
            locale
          )}`}
          passengerLabel={t("passenger")}
          passengerValue={summary.customerName}
          seatsLabel={t("seats")}
          seatsValue={summary.seatsList}
          amountLabel={booking.status === "confirmed" ? t("paid") : t("amount")}
          amountValue={formatXAF(booking.totalMinor, locale)}
          feeNote={
            (booking.bookingFeeMinor ?? 0) > 0
              ? t("inclFee", {
                  fee: formatXAF(booking.bookingFeeMinor!, locale),
                })
              : null
          }
          confirmed={booking.status === "confirmed"}
          qrHint={t("qrAfterPayment")}
          footer={t("receiptFooter")}
          tickets={booking.tickets.map((ticket) => ({
            id: ticket.id,
            seatNumber:
              ticket.tripId !== summary.firstTicket?.tripId
                ? `${t("seat", { seat: ticket.seatNumber })} · ${formatDate(
                    ticket.boarding?.at ?? ticket.departureAt,
                    locale
                  )} ${formatTime(ticket.boarding?.at ?? ticket.departureAt, locale)}`
                : t("seat", { seat: ticket.seatNumber }),
            passengerName: ticket.passengerName,
            qrCode: ticket.qrCode,
            statusLabel:
              booking.status === "pending"
                ? isAwaiting
                  ? t("awaitingPaymentTitle")
                  : t("kindReservation")
                : ticketStatusLabel(ticket.status, {
                    valid: t("statusValid"),
                    used: t("statusUsed"),
                    cancelled: t("statusCancelled"),
                    refunded: t("statusRefunded"),
                  }),
          }))}
        />
      </motion.div>

      <TicketActions
        receiptRef={receiptRef}
        reference={booking.reference}
        routeName={summary.routeName}
        departureAt={summary.departureAt}
        seatsList={summary.seatsList}
        ticketQrLines={summary.ticketQrLines}
        whatsappText={whatsappText}
        contact={booking.customer?.phone || booking.customer?.email}
      />
    </main>
  );
}
