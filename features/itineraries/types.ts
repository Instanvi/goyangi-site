import type {
  OnlineCustomerInput,
  OnlinePaymentInput,
  OnlinePassengerInput,
  PaymentMethod,
  PaymentProvider,
  PaymentStatus,
} from "@/lib/types";

export type ItineraryMode = "book" | "reserve";

export type ItineraryStatus =
  | "pending"
  | "confirmed"
  | "cancelled"
  | "expired"
  | "partially_cancelled";

export interface CreateItineraryLegInput {
  legSequence: 1 | 2;
  tripId: string;
  passengers: OnlinePassengerInput[];
}

export interface CreateItineraryInput {
  channel?: "online" | "mobile_app";
  mode: ItineraryMode;
  holdMinutes?: number;
  idempotencyKey: string;
  customer: OnlineCustomerInput;
  legs: CreateItineraryLegInput[];
  payment?: OnlinePaymentInput;
  /** Lets Core recognise the seats this browser is holding. */
  softHoldHolderId?: string;
  /** Admin-assigned promocode for the signed-in account */
  promoCode?: string;
}

export interface ItineraryTicket {
  boarding?: import("@/lib/types").RidePoint | null;
  alighting?: import("@/lib/types").RidePoint | null;
  id: string;
  seatNumber: string;
  passengerName: string;
  status: string;
  qrCode: string | null;
}

export interface ItineraryLeg {
  legSequence: number;
  bookingId: string;
  bookingReference: string;
  bookingStatus: string;
  operatorName: string;
  busClass?: string;
  origin: string;
  destination: string;
  departureAt: string;
  arrivalAt: string;
  totalMinor: number;
  paidMinor: number;
  qrEnabled: boolean;
  tickets: ItineraryTicket[];
}

export interface ItineraryDetail {
  id: string;
  reference: string;
  status: ItineraryStatus;
  mode?: ItineraryMode;
  currency: string;
  totalMinor: number;
  serviceFeeMinor: number;
  expiresAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  transfer: {
    hub: { locationId: string; name: string; city: string };
    layoverMinutes: number;
  } | null;
  payment?: { totalPaidMinor: number; outstandingMinor: number };
  legs: ItineraryLeg[];
}

export interface CreateItineraryResponse {
  itinerary: ItineraryDetail;
  payment: {
    id: string;
    status: PaymentStatus;
    method?: PaymentMethod;
    provider?: PaymentProvider | null;
  } | null;
  payments?: unknown[];
  checkoutUrl: string | null;
  instructions: string | null;
}

export interface ConfirmItineraryInput {
  contact: string;
  payment: OnlinePaymentInput;
}

export interface CancelItineraryInput {
  contact: string;
  reason?: string;
  legBookingId?: string;
}
