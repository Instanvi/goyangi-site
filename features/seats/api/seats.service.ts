import {
  BOOKING_TIMEOUT_MS,
  coreApi,
  extractApiErrorMessage,
} from "@/lib/client-api";
import type { ApiSuccessResponse } from "@/lib/types";
import type { LiveSeatMap } from "../types";

type RawSeatMap = Partial<LiveSeatMap> & {
  occupiedSeats?: string[];
  reservedSeats?: string[];
  leasedSeats?: string[];
};

function normalizeSeatMap(raw: RawSeatMap, tripId: string): LiveSeatMap {
  const occupied = Array.isArray(raw.occupiedSeats) ? raw.occupiedSeats : [];
  const reserved = Array.isArray(raw.reservedSeats) ? raw.reservedSeats : [];
  const leased = Array.isArray(raw.leasedSeats) ? raw.leasedSeats : [];

  return {
    tripId: raw.tripId ?? tripId,
    organizationId: raw.organizationId ?? "",
    priceMinor: raw.priceMinor ?? 0,
    currency: raw.currency ?? "XAF",
    seatsTotal: raw.seatsTotal ?? 0,
    seatsBooked: raw.seatsBooked ?? occupied.length,
    seatsAvailable: raw.seatsAvailable ?? 0,
    busClass: raw.busClass,
    occupiedSeats: occupied,
    reservedSeats: reserved,
    leasedSeats: leased,
    seatPrices: raw.seatPrices,
    ticketCategories: Array.isArray(raw.ticketCategories)
      ? raw.ticketCategories
      : [],
    layout: raw.layout ?? null,
    originStation: raw.originStation,
  };
}

/**
 * Live seat map: GET /api/v1/online/trips/:tripId/seats
 * (ONLINE_BOOKING_API.md + interconnection reserved/leased seats).
 */
export async function getTripSeats(tripId: string): Promise<LiveSeatMap> {
  try {
    const res = await coreApi.get<ApiSuccessResponse<RawSeatMap>>(
      `/online/trips/${encodeURIComponent(tripId)}/seats`,
      { timeout: BOOKING_TIMEOUT_MS }
    );
    return normalizeSeatMap(res.data.data ?? {}, tripId);
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not load seat map for this trip.")
    );
  }
}

export function isSeatBlocked(map: LiveSeatMap, seatNumber: string): boolean {
  return (
    map.occupiedSeats.includes(seatNumber) ||
    map.reservedSeats.includes(seatNumber) ||
    map.leasedSeats.includes(seatNumber)
  );
}

export const seatsService = {
  getTripSeats,
  isSeatBlocked,
};
