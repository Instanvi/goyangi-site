"use client";

import { useQuery } from "@tanstack/react-query";
import { quoteSeats } from "../api/pricing.service";
import type { PricingQuoteInput, PricingQuoteResult } from "../types";

export function useSeatQuote(input: PricingQuoteInput | null) {
  const seatsKey = (input?.seats ?? [])
    .map(
      (s) =>
        `${s.seatNumber}:${s.ticketCategoryId ?? ""}:${s.boardingStopId ?? ""}:${s.alightingStopId ?? ""}`
    )
    .join("|");

  return useQuery<PricingQuoteResult>({
    queryKey: ["pricing-quote", input?.tripId, input?.channel ?? "online", seatsKey],
    queryFn: () => quoteSeats(input!),
    enabled: Boolean(input?.tripId && (input.seats?.length ?? 0) > 0),
    staleTime: 15_000,
  });
}
