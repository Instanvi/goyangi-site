"use client";

import { useBookingStatusPoll } from "@/features/bookings/hooks/use-booking-status-poll";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import { useBookingStore } from "@/store/booking";

export function useTicketBooking() {
  const hydrated = useBookingStoreHydrated();
  const latestResponse = useBookingStore((state) => state.latestBookingResponse);
  const selectedTrip = useBookingStore((state) => state.selectedTrip);
  const booking = latestResponse?.booking ?? null;

  useBookingStatusPoll({
    scope: "ticket-status",
    enabled: Boolean(
      booking &&
        (booking.status === "pending" ||
          latestResponse?.payment?.status === "pending")
    ),
    contact: booking?.customer?.phone || booking?.customer?.email || undefined,
  });

  return { hydrated, latestResponse, selectedTrip, booking };
}
