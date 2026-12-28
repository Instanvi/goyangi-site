import type {
  CreateOnlineBookingResponse,
  OnlineBookingDetail,
  OnlinePayment,
  OnlinePaymentSummary,
} from "@/lib/types";

export function toPaymentSummary(payment: OnlinePayment): OnlinePaymentSummary {
  return {
    id: payment.id,
    status: payment.status,
    method: payment.method,
    amountMinor: payment.amountMinor,
    currency: payment.currency,
    provider: payment.provider,
    providerReference: payment.providerReference,
    failureReason: payment.failureReason ?? null,
    purpose: payment.purpose ?? null,
  };
}

/** Wraps a looked-up booking so the ticket page can show it. */
export function bookingResponseFromDetail(
  booking: OnlineBookingDetail
): CreateOnlineBookingResponse {
  const payment = booking.payments?.[0];
  return {
    booking,
    payment: payment ? toPaymentSummary(payment) : null,
    checkoutUrl: null,
    instructions: null,
  };
}

/** Returns the updated response, or null when nothing changed since the last one. */
export function mergePolledBooking(
  current: CreateOnlineBookingResponse,
  polled: OnlineBookingDetail
): CreateOnlineBookingResponse | null {
  const polledPayment = polled.payments?.[0] ?? null;
  const statusChanged = polled.status !== current.booking.status;
  const paymentChanged =
    polledPayment !== null && polledPayment.status !== current.payment?.status;
  if (!statusChanged && !paymentChanged) return null;

  return {
    booking: polled,
    payment: polledPayment
      ? toPaymentSummary(polledPayment)
      : current.payment ?? null,
    checkoutUrl: current.checkoutUrl ?? null,
    instructions:
      polled.status === "confirmed" ? null : current.instructions ?? null,
  };
}
