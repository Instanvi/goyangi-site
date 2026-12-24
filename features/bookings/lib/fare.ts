import type { TripTicketCategory } from "@/lib/types";
import type { PassengerDraft } from "@/features/bookings/store";
import type { PricingAppliedRule, PricingQuoteResult } from "@/features/pricing/types";
import { resolveReservationFeeMinor } from "@/features/bookings/lib/kind";

/** Local fallback only. Live quotes use platform booking fee (off by default). */
export const SERVICE_FEE_PER_PAX_MINOR = 0;

/** Local estimate when the quote API is unavailable (ticket category + 20% default deposit). */
export function computeBookingFare(opts: {
  passengers: Array<Pick<PassengerDraft, "ticketCategoryId">>;
  ticketCategories: TripTicketCategory[];
  unitPriceMinor: number;
  seatCount: number;
}) {
  const fareByCategoryId = new Map(
    opts.ticketCategories.map((c) => [c.id, c.priceMinor] as const)
  );
  const subtotalMinor = opts.passengers.reduce((sum, p) => {
    const catPrice = p.ticketCategoryId
      ? fareByCategoryId.get(p.ticketCategoryId)
      : undefined;
    return sum + (catPrice ?? opts.unitPriceMinor);
  }, 0);
  const serviceFeeMinor = SERVICE_FEE_PER_PAX_MINOR * opts.seatCount;
  const reservationFeeMinor = resolveReservationFeeMinor(0, subtotalMinor);
  return {
    subtotalMinor,
    serviceFeeMinor,
    reservationFeeMinor,
    reservationFeeIsDefaultPercent: true,
    bookingFeeMinor: serviceFeeMinor,
    amountDueToBookMinor: subtotalMinor + serviceFeeMinor,
    amountDueToReserveMinor: reservationFeeMinor,
    totalMinor: subtotalMinor + serviceFeeMinor,
    appliedRules: [] as PricingAppliedRule[],
  };
}

/** Prefer live server quote; fall back to local estimate while loading or on error. */
export function resolveQuotedFare(opts: {
  quote: PricingQuoteResult | undefined;
  fallback: ReturnType<typeof computeBookingFare>;
}) {
  if (!opts.quote) return opts.fallback;

  const appliedRules = mergeAppliedRules(opts.quote);
  const configuredReservationFee = Math.max(
    0,
    opts.quote.reservationFeeMinor ?? 0
  );
  const reservationFeeMinor = resolveReservationFeeMinor(
    configuredReservationFee,
    opts.quote.subtotalMinor
  );
  const reservationFeeIsDefaultPercent = configuredReservationFee <= 0;
  const bookingFeeMinor = Math.max(
    0,
    opts.quote.bookingFeeMinor ??
      Math.max(0, opts.quote.serviceFeeMinor - configuredReservationFee)
  );
  const amountDueToBookMinor =
    opts.quote.amountDueToBookMinor ??
    Math.max(0, opts.quote.subtotalMinor + bookingFeeMinor - (opts.quote.discountMinor ?? 0));
  const amountDueToReserveMinor =
    configuredReservationFee > 0
      ? (opts.quote.amountDueToReserveMinor ?? configuredReservationFee)
      : reservationFeeMinor;

  return {
    subtotalMinor: opts.quote.subtotalMinor,
    serviceFeeMinor: opts.quote.serviceFeeMinor,
    reservationFeeMinor,
    reservationFeeIsDefaultPercent,
    bookingFeeMinor,
    amountDueToBookMinor,
    amountDueToReserveMinor,
    totalMinor: opts.quote.totalMinor,
    appliedRules,
  };
}

/** Fare before the price rules, so fare + listed rules add up to the total. */
export function fareBeforeRules(
  subtotalMinor: number,
  rules: PricingAppliedRule[]
) {
  return subtotalMinor - rules.reduce((sum, rule) => sum + rule.deltaMinor, 0);
}

/** Collapse per-seat rule lines that share the same dimension+label into one row. */
export function mergeAppliedRules(
  quote: PricingQuoteResult
): PricingAppliedRule[] {
  const byKey = new Map<string, PricingAppliedRule>();
  for (const seat of quote.seats ?? []) {
    for (const rule of seat.appliedRules ?? []) {
      if (!rule || rule.deltaMinor === 0) continue;
      const key = `${rule.dimension}:${rule.label}`;
      const existing = byKey.get(key);
      if (existing) {
        existing.deltaMinor += rule.deltaMinor;
      } else {
        byKey.set(key, { ...rule });
      }
    }
  }
  return Array.from(byKey.values());
}
