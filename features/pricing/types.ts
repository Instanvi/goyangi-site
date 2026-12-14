export interface QuoteSeatInput {
  seatNumber: string;
}

export interface PricingQuoteInput {
  tripId: string;
  channel?: "online" | "counter";
  seats: QuoteSeatInput[];
}

export interface PricingQuoteSeatLine {
  seatNumber: string;
  baseFareMinor: number;
  finalFareMinor: number;
  appliedRules?: unknown[];
}

export interface PricingQuoteResult {
  tripId: string;
  currency: string;
  seats: PricingQuoteSeatLine[];
  subtotalMinor: number;
  serviceFeeMinor: number;
  totalMinor: number;
}
