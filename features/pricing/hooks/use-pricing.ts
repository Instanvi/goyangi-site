"use client";

import { useQuery, type QueryClient } from "@tanstack/react-query";
import { getChangePolicy, quoteSeats } from "../api/pricing.service";
import type { PricingQuoteInput, PricingQuoteResult } from "../types";

function seatQuoteKey(input: PricingQuoteInput) {
  const seatsKey = (input.seats ?? [])
    .map(
      (s) =>
        `${s.seatNumber ?? ""}:${s.ticketCategoryId ?? ""}:${s.boardingStopId ?? ""}:${s.alightingStopId ?? ""}`
    )
    .join("|");
  return [
    "pricing-quote",
    input.tripId,
    input.channel ?? "online",
    seatsKey,
  ] as const;
}

export function prefetchSeatQuote(
  queryClient: QueryClient,
  input: PricingQuoteInput
) {
  if (!input.tripId || !(input.seats?.length > 0)) return;
  return queryClient.prefetchQuery({
    queryKey: seatQuoteKey(input),
    queryFn: () => quoteSeats(input),
    staleTime: 15_000,
  });
}

export function useSeatQuote(input: PricingQuoteInput | null) {
  return useQuery<PricingQuoteResult>({
    queryKey: input
      ? seatQuoteKey(input)
      : ["pricing-quote", "idle"],
    queryFn: () => quoteSeats(input!),
    enabled: Boolean(input?.tripId && (input.seats?.length ?? 0) > 0),
    staleTime: 15_000,
  });
}

export function useChangePolicy(organizationId: string | undefined) {
  return useQuery({
    queryKey: ["change-policy", organizationId],
    queryFn: () => getChangePolicy(organizationId!),
    enabled: Boolean(organizationId),
    staleTime: 5 * 60_000,
    retry: false,
  });
}
