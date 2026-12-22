import type {
  StationConnectivity,
  StationOperatingStatus,
} from "@/features/trips/types";
import { isUnder24HoursToDeparture } from "@/features/bookings/lib/kind";

export type OriginBookabilityInput = {
  operatingStatus?: StationOperatingStatus | null;
  connectivity?: StationConnectivity | null;
  isSellable?: boolean | null;
};

export type SaleMode = "book" | "reserve";

export type SaleOptions = {
  /** Pay the full fare now. */
  canBook: boolean;
  /** Pay a deposit to hold seats, fare later. */
  canReserve: boolean;
  /** Why booking is unavailable, when it is. */
  bookBlock: "offline_same_day" | "station_closed" | null;
};

/** YYYY-MM-DD in the operating timezone, whatever the visitor's own timezone. */
function travelDayKey(at: string | number): string {
  return new Date(at).toLocaleDateString("en-CA", {
    timeZone: "Africa/Douala",
  });
}

/**
 * What can be sold online for one departure. Mirrors Core's `canBookOnlineOrigin`
 * and 24h reservation cutoff:
 * - offline terminal: no same-day booking; later days can be booked
 * - closed/inactive station: reservation only
 * - reservation: only when departure is at least 24h away
 */
export function getSaleOptions(input: {
  origin?: OriginBookabilityInput | null;
  departureAt?: string | null;
  allowReservations?: boolean;
  now?: number;
}): SaleOptions {
  const { origin, departureAt, allowReservations = true } = input;
  const now = input.now ?? Date.now();

  const hasSignal =
    origin?.operatingStatus != null ||
    origin?.connectivity != null ||
    origin?.isSellable != null;
  const operating =
    origin?.operatingStatus ??
    (origin?.isSellable === true || !hasSignal ? "active" : "inactive");
  const live = !hasSignal || origin?.connectivity === "online";
  const sameDay =
    !departureAt || travelDayKey(departureAt) <= travelDayKey(now);

  const bookBlock =
    operating !== "active"
      ? "station_closed"
      : !live && sameDay
        ? "offline_same_day"
        : null;

  return {
    canBook: bookBlock === null,
    canReserve:
      allowReservations &&
      Boolean(departureAt) &&
      !isUnder24HoursToDeparture(departureAt, now),
    bookBlock,
  };
}

/**
 * A connection is sold as one unit, so every leg must allow the action.
 * Core only accepts connection reservations when a leg's origin is not live.
 */
export function getConnectionSaleOptions(
  legs: Array<{
    origin?: OriginBookabilityInput | null;
    departureAt?: string | null;
  }>,
  now: number = Date.now()
): SaleOptions {
  const options = legs.map((leg) => getSaleOptions({ ...leg, now }));
  const allLive = legs.every(
    ({ origin }) =>
      !origin ||
      ((origin.operatingStatus ?? "active") === "active" &&
        (origin.connectivity ?? "online") === "online")
  );
  return {
    canBook: options.every((o) => o.canBook),
    canReserve: !allLive && options.every((o) => o.canReserve),
    bookBlock: options.find((o) => o.bookBlock)?.bookBlock ?? null,
  };
}

/**
 * Keep the passenger's choice. The only automatic switch is book → reserve when
 * booking is impossible; a reservation is never turned into a full charge.
 */
export function resolveSaleMode(
  chosen: SaleMode,
  options: SaleOptions
): SaleMode {
  if (chosen === "book" && !options.canBook && options.canReserve) {
    return "reserve";
  }
  return chosen;
}
