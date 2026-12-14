import type { TripTicketCategory } from "@/lib/types";
import type { PassengerDraft } from "@/features/bookings/store";

export const SERVICE_FEE_PER_PAX_MINOR = 300;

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
  return {
    subtotalMinor,
    serviceFeeMinor,
    totalMinor: subtotalMinor + serviceFeeMinor,
  };
}
