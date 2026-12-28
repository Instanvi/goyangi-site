import { coreApi, extractApiErrorMessage } from "@/lib/client-api";
import type {
  ApiSuccessResponse,
  BookingChange,
  BookingChangeTicket,
  ChangeAvailability,
  CreateOnlineBookingResponse,
  OnlinePaymentInput,
  OnlineTrip,
} from "@/lib/types";

export interface ChangeCharge {
  feeMinor: number;
  fareDifferenceMinor: number;
  totalMinor: number;
}

export type RescheduleTrip = OnlineTrip & { estimatedChange: ChangeCharge };

export interface RescheduleOptions {
  availability: ChangeAvailability;
  fromTripId: string | null;
  routeId: string | null;
  paymentMethods: string[];
  trips: RescheduleTrip[];
  days: Array<{ date: string; lowestChangeMinor: number; availableTrips: number }>;
}

export interface RescheduleQuoteInput {
  contact: string;
  tripId: string;
  tickets: Array<{ ticketId: string; seatNumber: string }>;
}

export interface RescheduleQuote extends ChangeCharge {
  fromTripId: string;
  toTripId: string;
  fromDepartureAt: string;
  toDepartureAt: string;
  tickets: Array<BookingChangeTicket & { totalMinor: number }>;
  oldFareMinor: number;
  newFareMinor: number;
  currency: string;
  waived: boolean;
  paymentMethods: string[];
}

export interface RescheduleInput extends RescheduleQuoteInput {
  idempotencyKey: string;
  payment?: OnlinePaymentInput;
  expectedTotalMinor?: number;
}

export interface RescheduleResult extends CreateOnlineBookingResponse {
  change: BookingChange;
}

async function call<T>(
  request: () => Promise<{ data: ApiSuccessResponse<T> }>,
  fallback: string
): Promise<T> {
  try {
    return (await request()).data.data;
  } catch (error) {
    throw new Error(extractApiErrorMessage(error, fallback));
  }
}

const base = (reference: string) =>
  `/online/bookings/${encodeURIComponent(reference.trim().toUpperCase())}`;

export function getRescheduleOptions(
  reference: string,
  params: { contact: string; ticketId?: string; dateFrom?: string; dateTo?: string }
) {
  return call<RescheduleOptions>(
    () => coreApi.get(`${base(reference)}/reschedule-options`, { params }),
    "Could not load other departures."
  );
}

export function quoteReschedule(reference: string, input: RescheduleQuoteInput) {
  return call<RescheduleQuote>(
    () => coreApi.post(`${base(reference)}/reschedule-quote`, input),
    "Could not price this change."
  );
}

export function rescheduleBooking(reference: string, input: RescheduleInput) {
  return call<RescheduleResult>(
    () => coreApi.post(`${base(reference)}/reschedule`, input),
    "Could not change this trip."
  );
}

export function getRescheduleStatus(reference: string, changeId: string, contact: string) {
  return call<RescheduleResult>(
    () =>
      coreApi.get(`${base(reference)}/reschedule/${encodeURIComponent(changeId)}`, {
        params: { contact },
      }),
    "Could not check this change."
  );
}

export function abandonReschedule(reference: string, changeId: string, contact: string) {
  return call<RescheduleResult>(
    () =>
      coreApi.post(`${base(reference)}/reschedule/${encodeURIComponent(changeId)}/cancel`, {
        contact,
      }),
    "Could not drop this change."
  );
}
