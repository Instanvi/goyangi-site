import type { PreviewTrip } from "../types";

export type TicketStatusKey =
  | "tripCancelled"
  | "cancelled"
  | "expired"
  | "refunded"
  | "reserved"
  | "waitingPayment"
  | "missed"
  | "checkedIn"
  | "used"
  | "confirmed";

const BOOKING: Record<string, TicketStatusKey> = {
  cancelled: "cancelled",
  expired: "expired",
  refunded: "refunded",
};
const SEAT: Record<string, TicketStatusKey> = {
  cancelled: "cancelled",
  refunded: "refunded",
  no_show: "missed",
  checked_in: "checkedIn",
  used: "used",
};

/** Same order as the table in core's docs/in-app-chat/PRD.md. */
export function ticketStatus(
  trip: Pick<PreviewTrip, "tripStatus" | "bookingStatus" | "bookingKind">,
  seatStatus?: string,
): TicketStatusKey {
  if (trip.tripStatus === "cancelled") return "tripCancelled";
  if (BOOKING[trip.bookingStatus]) return BOOKING[trip.bookingStatus];
  if (trip.bookingStatus === "pending") {
    return trip.bookingKind === "reservation" ? "reserved" : "waitingPayment";
  }
  return (seatStatus && SEAT[seatStatus]) || "confirmed";
}
