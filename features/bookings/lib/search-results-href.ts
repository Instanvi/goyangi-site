import { toISODateString } from "@/lib/utils";
import type { PendingReturn } from "@/features/bookings/store";
import type { OnlineTrip } from "@/lib/types";
import type { TripConnection } from "@/features/trips/types";

/** Rebuild the results URL for the trip the passenger is booking. */
export function searchResultsHref(
  locale: string,
  input: {
    trip?: OnlineTrip | null;
    connection?: TripConnection | null;
    passengerCount: number;
    pendingReturn?: PendingReturn | null;
  },
) {
  const params = new URLSearchParams();
  const pax = Math.max(1, input.passengerCount || 1);
  const pending = input.pendingReturn;

  if (pending) {
    const returning = Boolean(pending.outbound);
    params.set("from", returning ? pending.from : pending.to);
    params.set("to", returning ? pending.to : pending.from);
    params.set("date", pending.outboundDate);
    params.set("tripType", "round-trip");
    params.set("returnDate", pending.date);
    if (returning) params.set("leg", "return");
    params.set("pax", String(pending.pax || pax));
    return `/${locale}/search?${params.toString()}`;
  }

  const trip = input.trip;
  const connection = input.connection;
  const from = trip?.originCity || connection?.legs[0]?.origin;
  const to = trip?.destinationCity || connection?.legs.at(-1)?.destination;
  const departureAt = trip?.departureAt || connection?.legs[0]?.departureAt;
  if (!from || !to || !departureAt) return `/${locale}/search`;

  params.set("from", from);
  params.set("to", to);
  params.set("date", toISODateString(departureAt));
  params.set("pax", String(pax));
  return `/${locale}/search?${params.toString()}`;
}
