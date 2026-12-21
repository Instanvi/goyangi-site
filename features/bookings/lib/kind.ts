import type { BookingKind, OnlineBookingDetail } from "@/lib/types";

export const RESERVATION_MIN_HOURS_BEFORE_DEPARTURE = 24;
export const DEFAULT_RESERVATION_FEE_PERCENT = 20;

/**
 * Fallback 20% reservation deposit calculation when no flat operator fee (> 0)
 * is configured. Mirrors Core's `resolveReservationFeeMinor` with no extra DB field.
 */
export function resolveReservationFeeMinor(
  configuredFeeMinor: number | null | undefined,
  subtotalMinor: number
): number {
  const configured = configuredFeeMinor ?? 0;
  if (configured > 0) return configured;
  return Math.round(
    (Math.max(0, subtotalMinor) * DEFAULT_RESERVATION_FEE_PERCENT) / 100
  );
}

/** True when the trip departs in less than 24 hours (reservations are blocked). */
export function isUnder24HoursToDeparture(
  departureAt: string | Date | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!departureAt) return false;
  const depMs =
    departureAt instanceof Date
      ? departureAt.getTime()
      : new Date(departureAt).getTime();
  if (!Number.isFinite(depMs)) return false;
  return depMs - nowMs < RESERVATION_MIN_HOURS_BEFORE_DEPARTURE * 60 * 60 * 1000;
}

/** Resolve booking kind from API field with legacy fallback. */
export function resolveBookingKind(
  input: Pick<OnlineBookingDetail, "kind" | "reservationFeeMinor">
): BookingKind {
  if (input.kind === "reservation" || input.kind === "booking") {
    return input.kind;
  }
  return (input.reservationFeeMinor ?? 0) > 0 ? "reservation" : "booking";
}

export function isAwaitingPayment(
  input: Pick<OnlineBookingDetail, "kind" | "status" | "reservationFeeMinor">
): boolean {
  return (
    input.status === "pending" && resolveBookingKind(input) === "booking"
  );
}

export function isFeeUnpaidReservation(
  input: Pick<
    OnlineBookingDetail,
    "kind" | "status" | "reservationFeeMinor" | "reservationActive"
  >
): boolean {
  return (
    input.status === "pending" &&
    resolveBookingKind(input) === "reservation" &&
    !input.reservationActive
  );
}

/** Format remaining seconds as `Xh Ym` when >= 1h, else `MM:SS`. */
export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  if (safe >= 3600) {
    const hh = Math.floor(safe / 3600);
    const mm = Math.floor((safe % 3600) / 60);
    return `${hh}h ${String(mm).padStart(2, "0")}m`;
  }
  const mm = Math.floor(safe / 60);
  const ss = safe % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}
