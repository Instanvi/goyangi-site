"use client";

import { useMemo } from "react";
import { useSeatQuote } from "@/features/pricing/hooks/use-pricing";
import type { TripConnection } from "@/features/trips/types";

function legQuoteInput(tripId: string | undefined, seats: string[]) {
  if (!tripId || seats.length === 0) return null;
  return {
    tripId,
    channel: "online" as const,
    seats: seats.map((seatNumber) => ({ seatNumber })),
  };
}

/**
 * Real price of a connecting journey for everyone travelling. The connection itself only
 * carries a base fare for one passenger, used until both legs are quoted.
 */
export function useConnectionFare(
  connection: TripConnection | null,
  leg1Seats: string[],
  leg2Seats: string[],
  passengerCount: number
) {
  const leg1TripId = connection?.legs[0]?.tripId;
  const leg2TripId = connection?.legs[1]?.tripId;
  const leg1 = useSeatQuote(
    useMemo(() => legQuoteInput(leg1TripId, leg1Seats), [leg1TripId, leg1Seats])
  ).data;
  const leg2 = useSeatQuote(
    useMemo(() => legQuoteInput(leg2TripId, leg2Seats), [leg2TripId, leg2Seats])
  ).data;

  const pax = Math.max(1, passengerCount);
  const estimate = (connection?.grandTotalMinor ?? 0) * pax;
  const complete = leg1Seats.length === pax && leg2Seats.length === pax;
  if (!leg1 || !leg2 || !complete) {
    return { bookMinor: estimate, reserveMinor: estimate, isQuoted: false };
  }
  const fares = leg1.subtotalMinor + leg2.subtotalMinor;
  return {
    /** Pay now: fares plus the platform booking fee, if any. */
    bookMinor: fares + (leg1.bookingFeeMinor ?? 0) + (leg2.bookingFeeMinor ?? 0),
    /** Pay later: fares plus each operator's reservation fee. */
    reserveMinor:
      fares + (leg1.reservationFeeMinor ?? 0) + (leg2.reservationFeeMinor ?? 0),
    isQuoted: true,
  };
}
