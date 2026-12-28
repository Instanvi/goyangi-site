"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { PAYMENT_POLL_MS } from "@/features/bookings/constants";
import { lookupOnlineBooking } from "@/lib/api/trips";
import { useBookingStore } from "@/store/booking";

export function useTicketBooking() {
  const latestResponse = useBookingStore((state) => state.latestBookingResponse);
  const selectedTrip = useBookingStore((state) => state.selectedTrip);
  const setLatestBookingResponse = useBookingStore(
    (state) => state.setLatestBookingResponse
  );
  const booking = latestResponse?.booking ?? null;
  const contact =
    booking?.customer?.phone || booking?.customer?.email || undefined;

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

  useEffect(() => {
    if (!booking || !polledBooking) return;

    const statusChanged = polledBooking.status !== booking.status;
    const polledPayment = polledBooking.payments?.[0] ?? null;
    const paymentChanged =
      polledPayment && polledPayment.status !== latestResponse?.payment?.status;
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

  return { latestResponse, selectedTrip, booking };
}
