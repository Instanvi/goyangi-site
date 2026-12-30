import type { PassengerDraft } from "@/features/bookings/store";
import type { CardPayload } from "@/features/bookings/lib/payment-options";
import type { PricingQuoteInput } from "@/features/pricing/types";
import type { SaleOptions } from "@/features/trips/lib/origin-bookability";
import type {
  AccountBookingItem,
  IdDocType,
  OnlineBookingDetail,
  OnlineCustomerInput,
  OnlinePassengerInput,
  OnlinePaymentInput,
  PassengerGender,
  PaymentMethod,
  PaymentProvider,
} from "@/lib/types";
import { normalizePhone, routeStopId } from "@/lib/utils";

export function passengerFromDraft(
  draft: PassengerDraft,
  seatNumber: string = draft.seatNumber
): OnlinePassengerInput {
  return {
    firstName: draft.firstName.trim(),
    lastName: draft.lastName.trim(),
    seatNumber,
    phone: normalizePhone(draft.phone),
    gender: (draft.gender || undefined) as PassengerGender | undefined,
    idDocType: (draft.idDocType || undefined) as IdDocType | undefined,
    idDocNumber: draft.idDocNumber?.trim() || undefined,
    luggageCount: Number.isFinite(draft.luggageCount) ? draft.luggageCount : 0,
    ticketCategoryId: draft.ticketCategoryId || undefined,
  };
}

export function hasPassengerName(draft: PassengerDraft) {
  return (
    draft.firstName.trim().length >= 2 && draft.lastName.trim().length >= 2
  );
}

export function buildPaymentInput({
  method,
  provider,
  phoneNumber,
  customer,
  card,
  returnPath,
}: {
  method: PaymentMethod;
  provider: PaymentProvider;
  phoneNumber?: string;
  customer: OnlineCustomerInput;
  card?: CardPayload;
  returnPath: string;
}): OnlinePaymentInput {
  return {
    method,
    provider,
    phoneNumber,
    email: customer.email || undefined,
    customerName: `${customer.firstName} ${customer.lastName}`.trim(),
    ...(card ? { card } : {}),
    returnUrl:
      typeof window !== "undefined"
        ? `${window.location.origin}${returnPath}`
        : undefined,
  };
}

export function saleBlockKey(options: SaleOptions, reserveMode: boolean) {
  if (reserveMode) {
    if (options.canReserve) return null;
    return options.canBook ? "reserveClosedBookNow" : "reserveBlockedUnder24h";
  }
  if (options.canBook) return null;
  return options.bookBlock === "offline_same_day"
    ? "offlineSameDay"
    : "stationClosed";
}

export function buildSeatQuoteInput({
  tripId,
  seats,
  boardingStopId,
  alightingStopId,
}: {
  tripId: string;
  seats: Array<{ seatNumber: string; ticketCategoryId?: string }>;
  boardingStopId: string | null;
  alightingStopId: string | null;
}): PricingQuoteInput | null {
  if (!tripId || seats.length === 0) return null;
  const board = routeStopId(boardingStopId) || undefined;
  const alight = routeStopId(alightingStopId) || undefined;
  return {
    tripId,
    channel: "online",
    seats: seats.map((seat) => ({
      seatNumber: seat.seatNumber,
      ticketCategoryId: seat.ticketCategoryId || undefined,
      boardingStopId: board,
      alightingStopId: alight,
    })),
  };
}

export function toAccountBookingItem(
  booking: OnlineBookingDetail,
  reserveMode: boolean
): AccountBookingItem {
  return {
    id: booking.id,
    reference: booking.reference,
    kind: booking.kind ?? (reserveMode ? "reservation" : "booking"),
    status: booking.status,
    expiresAt: booking.expiresAt ?? null,
    channel: booking.channel,
    totalMinor: booking.totalMinor,
    currency: booking.currency,
    createdAt: booking.createdAt,
  };
}
