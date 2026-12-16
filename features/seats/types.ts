export type {
  LayoutSeat,
  LayoutSeatType,
  OnlineSeatMapResponse,
  SeatLayout,
  TripTicketCategory,
} from "@/lib/types";

export interface SeatPriceBreakdown {
  seatCategory?: string;
  priceMinor: number;
  breakdown?: Record<string, unknown>;
}

/** Extended seat map matching ONLINE_BOOKING + interconnection MD. */
export interface LiveSeatMap {
  tripId: string;
  organizationId: string;
  priceMinor: number;
  currency: string;
  seatsTotal: number;
  seatsBooked: number;
  seatsAvailable: number;
  busClass?: string;
  occupiedSeats: string[];
  /** Pending holds — not selectable */
  reservedSeats: string[];
  /** POS counter leases — not selectable */
  leasedSeats: string[];
  seatPrices?: Record<string, SeatPriceBreakdown>;
  ticketCategories?: import("@/lib/types").TripTicketCategory[];
  layout: import("@/lib/types").SeatLayout | null;
  originStation?: {
    locationId?: string;
    operatingStatus?: "active" | "closed" | "inactive";
    connectivity?: "online" | "offline" | "unknown";
    isSellable?: boolean;
  };
}

export type SeatLiveEventType =
  | "seat.booked"
  | "seat.released"
  | "seat.updated"
  | "lease.granted"
  | "lease.released";

/** Normalized seat occupancy patch from `/live` Socket.IO events. */
export interface SeatLiveEvent {
  eventType: SeatLiveEventType;
  tripId?: string;
  seatNumbers?: string[];
  /** hold = pending reserve; book = confirmed; release / lease_* from aliases */
  reason?: "hold" | "book" | "release" | "lease" | "lease_granted" | "lease_released" | string;
  status?: string;
  bookingId?: string | null;
  reference?: string | null;
}

/** Raw envelope shape emitted by core `LiveGateway` / `PosEventsService`. */
export interface SeatLiveEventEnvelope {
  eventType?: SeatLiveEventType | string;
  tripId?: string | null;
  payload?: {
    tripId?: string;
    seatNumbers?: string[];
    seats?: string[];
    reason?: string;
    status?: string;
    bookingId?: string | null;
    reference?: string | null;
    lease?: { seatNumbers?: string[]; tripId?: string };
  } | null;
  seatNumbers?: string[];
  reason?: string;
  status?: string;
}
