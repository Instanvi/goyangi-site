"use client";

import { useMemo } from "react";
import { useLocale } from "next-intl";
import { buildSeatQuoteInput } from "@/features/bookings/lib/checkout-payload";
import {
  computeBookingFare,
  resolveQuotedFare,
} from "@/features/bookings/lib/fare";
import type { PassengerEntryValues } from "@/features/bookings/lib/passengers-schema";
import { useSeatQuote } from "@/features/pricing/hooks/use-pricing";
import type { TripTicketCategory } from "@/lib/types";
import { formatXAF, routeStopId } from "@/lib/utils";
import { useBookingStore } from "@/store/booking";

export function sortTicketCategories(
  categories: TripTicketCategory[] | undefined
): TripTicketCategory[] {
  return [...(categories ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.priceMinor - b.priceMinor
  );
}

export function usePassengersFare({
  tripId,
  seats,
  passengers,
  ticketCategories,
}: {
  tripId: string;
  seats: string[];
  passengers: PassengerEntryValues[] | undefined;
  ticketCategories: TripTicketCategory[];
}) {
  const locale = useLocale();
  const boardingStopId = useBookingStore((s) => s.boardingStopId);
  const alightingStopId = useBookingStore((s) => s.alightingStopId);
  const unitPriceMinor = useBookingStore(
    (s) => s.segmentPriceMinor ?? s.selectedTrip?.priceMinor ?? 5000
  );

  // Trip fares cover the whole route: ask core what each type costs on this ride.
  const categoryQuoteInput = useMemo(() => {
    if (!tripId || ticketCategories.length === 0) return null;
    return {
      tripId,
      channel: "online" as const,
      seats: ticketCategories.map((category) => ({
        ticketCategoryId: category.id,
        boardingStopId: routeStopId(boardingStopId) || undefined,
        alightingStopId: routeStopId(alightingStopId) || undefined,
      })),
    };
  }, [tripId, ticketCategories, boardingStopId, alightingStopId]);
  const { data: categoryQuote } = useSeatQuote(categoryQuoteInput);
  const ridePrices = useMemo(
    () =>
      new Map(
        (categoryQuote?.seats ?? []).map((line) => [
          line.ticketCategoryId,
          line.segmentFareMinor ?? line.baseFareMinor,
        ])
      ),
    [categoryQuote]
  );

  const quoteInput = useMemo(
    () =>
      buildSeatQuoteInput({
        tripId,
        seats: seats.map((seatNumber, i) => ({
          seatNumber,
          ticketCategoryId: passengers?.[i]?.ticketCategoryId,
        })),
        boardingStopId,
        alightingStopId,
      }),
    [tripId, seats, passengers, boardingStopId, alightingStopId]
  );
  const { data: quote } = useSeatQuote(quoteInput);
  const fare = resolveQuotedFare({
    quote,
    fallback: computeBookingFare({
      passengers: passengers ?? [],
      ticketCategories: ticketCategories.flatMap((category) => {
        const priceMinor = ridePrices.get(category.id);
        return priceMinor === undefined ? [] : [{ ...category, priceMinor }];
      }),
      unitPriceMinor,
      seatCount: seats.length,
    }),
  });

  const categoryLabel = (category: TripTicketCategory) => {
    const price = ridePrices.get(category.id);
    return price === undefined
      ? category.name
      : `${category.name} · ${formatXAF(price, locale)}`;
  };

  return { fare, quoteInput, categoryLabel };
}
