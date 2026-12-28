import { z } from "zod";
import { BK_CODE_RE, TKT_CODE_RE } from "@/components/manage/VerifyCodeOtpInput";
import { lookupOnlineBooking } from "@/features/bookings/api/bookings.service";
import { resolveBookingKind } from "@/features/bookings/lib/kind";
import { lookupItinerary } from "@/features/itineraries/api/itineraries.service";
import type { OnlineBookingDetail } from "@/lib/types";
import { formatDate, formatTime, isValidEmail, isValidPhone } from "@/lib/utils";

export type ManageMode = "lookup" | "verify";
export type VerifyKind = "reservation" | "booking";

export const DEFAULT_CANCEL_REASON = "Customer requested cancellation";

export function createLookupSchema(messages: {
  reference: string;
  contact: string;
  contactInvalid: string;
}) {
  return z.object({
    reference: z.string().trim().min(4, messages.reference),
    contact: z
      .string()
      .trim()
      .min(5, messages.contact)
      .refine(isValidContact, messages.contactInvalid),
  });
}

export function createVerifySchema(message: string) {
  return z.object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .refine((v) => BK_CODE_RE.test(v) || TKT_CODE_RE.test(v), message),
  });
}

export type LookupValues = z.infer<ReturnType<typeof createLookupSchema>>;
export type VerifyValues = z.infer<ReturnType<typeof createVerifySchema>>;

export function isValidContact(value: string) {
  return isValidPhone(value) || isValidEmail(value);
}

export function verifyKindFor(code: string): VerifyKind {
  return !code || code.startsWith("BK-") ? "reservation" : "booking";
}

export async function lookupByRef(reference: string, contact: string) {
  if (reference.startsWith("IT-")) {
    const found = await lookupItinerary(reference, contact);
    return { kind: "itinerary" as const, found };
  }
  const found = await lookupOnlineBooking(reference, contact);
  return { kind: "booking" as const, found };
}

export function hasUsableTicket(booking: OnlineBookingDetail) {
  return !["cancelled", "expired", "refunded"].includes(booking.status);
}

export function isCancellable(status: string) {
  return status === "confirmed" || status === "pending";
}

export function seatList(booking: OnlineBookingDetail) {
  const kept = booking.tickets.filter(
    (ticket) => ticket.status !== "cancelled" && ticket.status !== "refunded"
  );
  return (kept.length ? kept : booking.tickets).map((ticket) => ticket.seatNumber).join(", ");
}

export function dateTime(iso: string, locale: string) {
  return `${formatDate(iso, locale)} · ${formatTime(iso, locale)}`;
}

export function bookingStatusKey(booking: OnlineBookingDetail) {
  switch (booking.status) {
    case "confirmed":
      return "statusConfirmed";
    case "cancelled":
      return "statusCancelled";
    case "expired":
      return "statusExpired";
    case "pending":
      if (resolveBookingKind(booking) === "booking") return "statusAwaitingPayment";
      return booking.reservationActive ? "statusReserved" : "statusFeeUnpaid";
    default:
      return null;
  }
}

export function statusBadgeClass(status: OnlineBookingDetail["status"]) {
  if (status === "confirmed") {
    return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300";
  }
  if (status === "pending") {
    return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300";
  }
  return "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300";
}
