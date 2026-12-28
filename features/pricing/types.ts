export interface QuoteSeatInput {
  /** Left out when only the fare of a ticket type is needed. */
  seatNumber?: string;
  ticketCategoryId?: string;
  boardingStopId?: string;
  alightingStopId?: string;
  seatCategory?: string;
}

export interface PricingQuoteInput {
  tripId: string;
  channel?: "online" | "counter" | "mobile_app";
  seats: QuoteSeatInput[];
  discountMinor?: number;
}

export interface PricingAppliedRule {
  dimension: "bus_category" | "seat_category" | "departure_window" | "lead_time";
  ruleId: string | null;
  label: string;
  adjustmentType: "percentage" | "fixed_minor";
  adjustmentValue: number;
  deltaMinor: number;
}

export interface PricingQuoteSeatLine {
  seatNumber: string | null;
  ticketCategoryId?: string | null;
  baseFareMinor: number;
  segmentFareMinor?: number;
  finalFareMinor: number;
  busCategoryDeltaMinor?: number;
  seatCategoryDeltaMinor?: number;
  departureTimeDeltaMinor?: number;
  leadTimeDeltaMinor?: number;
  appliedRules?: PricingAppliedRule[];
}

export interface PricingQuoteResult {
  tripId: string;
  currency: string;
  seats: PricingQuoteSeatLine[];
  subtotalMinor: number;
  serviceFeeMinor: number;
  unitServiceFeeMinor?: number;
  unitBookingFeeMinor?: number;
  reservationFeeMinor?: number;
  bookingFeeMinor?: number;
  discountMinor?: number;
  totalMinor: number;
  /** Fare + booking fee (pay now when booking immediately). */
  amountDueToBookMinor?: number;
  /** Reservation fee only (pay to activate a hold). */
  amountDueToReserveMinor?: number;
}

export interface ChangePolicy {
  organizationId: string;
  cancellation: {
    cutoffMinutes: number;
    tiers: Array<{
      name: string;
      minHoursBeforeDeparture: number;
      refundPercent: number;
      minFeeMinor: number;
    }>;
  };
  reschedule: {
    enabled: boolean;
    selfService: boolean;
    cutoffMinutes: number;
    maxChangesPerTicket: number;
    tiers: Array<{
      name: string;
      minHoursBeforeDeparture: number;
      feeType: "percentage" | "fixed_minor";
      feeValue: number;
    }>;
  };
}
