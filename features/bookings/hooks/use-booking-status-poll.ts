"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { lookupOnlineBooking } from "@/features/bookings/api/bookings.service";
import { PAYMENT_POLL_MS } from "@/features/bookings/constants";
import { mergePolledBooking } from "@/features/bookings/lib/booking-response";
import { useBookingStore } from "@/store/booking";

/** Follows the latest booking while `enabled` and keeps the store in sync. */
export function useBookingStatusPoll({
  scope,
  enabled,
  contact,
}: {
  scope: string;
  enabled: boolean;
  contact?: string;
}) {
  const latestResponse = useBookingStore((s) => s.latestBookingResponse);
  const setLatestBookingResponse = useBookingStore(
    (s) => s.setLatestBookingResponse
  );
  const reference = latestResponse?.booking?.reference;

  const { data: polledBooking } = useQuery({
    queryKey: [scope, reference, contact],
    queryFn: () => lookupOnlineBooking(reference!, contact),
    enabled: enabled && Boolean(reference),
    refetchInterval: enabled ? PAYMENT_POLL_MS : false,
    retry: false,
  });

  useEffect(() => {
    if (!polledBooking || !latestResponse?.booking) return;
    const next = mergePolledBooking(latestResponse, polledBooking);
    if (next) setLatestBookingResponse(next);
  }, [polledBooking, latestResponse, setLatestBookingResponse]);

  return polledBooking;
}
