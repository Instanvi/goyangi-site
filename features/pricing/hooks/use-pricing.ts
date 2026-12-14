"use client";

import { useMutation } from "@tanstack/react-query";
import { quoteSeats } from "../api/pricing.service";
import type { PricingQuoteInput } from "../types";

export function useSeatQuote() {
  return useMutation({
    mutationFn: (input: PricingQuoteInput) => quoteSeats(input),
  });
}
