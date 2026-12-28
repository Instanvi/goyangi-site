"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  CreateOnlineBookingResponse,
  OnlineBookingDetail,
  OnlineCustomerInput,
  OnlineTrip,
  PaymentMethod,
  PaymentProvider,
} from "@/lib/types";
import type {
  CreateItineraryResponse,
  ItineraryDetail,
} from "@/features/itineraries/types";
import type { TripConnection } from "@/features/trips/types";
import { generateIdempotencyKey, routeStopId } from "@/lib/utils";

export interface RecentSearch {
  from: string;
  fromName: string;
  to: string;
  toName: string;
  date: string;
  pax: number;
}

export type CheckoutMode = "book" | "reserve";

/** Return leg of a round trip, still to be booked once the outbound ticket is done. */
export interface PendingReturn {
  /** URL slugs: the return goes from the outbound destination back to its origin. */
  from: string;
  fromName: string;
  to: string;
  toName: string;
  date: string;
  pax: number;
  outboundDate: string;
  /** Trip(s) of the chosen outbound: one bus, or both legs of a connection. */
  outboundTripIds: string[];
  /** Set once the outbound booking or itinerary has been created. */
  outbound?: {
    kind: "booking" | "itinerary";
    reference: string;
    contact: string | null;
  };
  /** Return trip picked from the return leg; booking it ends the round trip. */
  returnTripIds?: string[];
}

function bookingTripIds(booking: OnlineBookingDetail): string[] {
  return (booking.tickets ?? []).map((t) => t.tripId);
}

function isBookingSecured(booking: OnlineBookingDetail): boolean {
  return (
    booking.status === "confirmed" ||
    booking.status === "completed" ||
    Boolean(booking.reservationActive)
  );
}

/** Links a newly created booking to the round trip it belongs to. */
function trackRoundTrip(
  pendingReturn: PendingReturn | null,
  booking: OnlineBookingDetail,
  contact: string | null
): PendingReturn | null {
  if (!pendingReturn?.outboundTripIds) return pendingReturn;
  const tripIds = bookingTripIds(booking);
  if (
    isBookingSecured(booking) &&
    pendingReturn.returnTripIds?.some((id) => tripIds.includes(id))
  ) {
    return null;
  }
  if (
    !pendingReturn.outbound &&
    pendingReturn.outboundTripIds.some((id) => tripIds.includes(id))
  ) {
    return {
      ...pendingReturn,
      outbound: { kind: "booking", reference: booking.reference, contact },
    };
  }
  return pendingReturn;
}

/** Draft passenger row filled on the passengers step (before payment). */
export interface PassengerDraft {
  seatNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  gender?: string;
  idDocType?: string;
  idDocNumber?: string;
  luggageCount: number;
  ticketCategoryId?: string;
  /** Second-leg ticket type on a connecting journey. */
  leg2TicketCategoryId?: string;
}

interface BookingState {
  selectedTrip: OnlineTrip | null;
  selectedConnection: TripConnection | null;
  activeConnectionLeg: 1 | 2;
  leg1Seats: string[];
  leg2Seats: string[];
  passengerCount: number;
  selectedSeats: string[];
  boardingStopId: string | null;
  alightingStopId: string | null;
  segmentPriceMinor: number | null;
  holdExpiresAt: number | null;
  /** Stable browser id for `/live` soft-holds on seat click. */
  softHoldHolderId: string | null;
  /** Email/phone used to cancel or confirm a pending booking hold. */
  holdContact: string | null;
  idempotencyKey: string | null;
  checkoutMode: CheckoutMode;
  customer: OnlineCustomerInput | null;
  passengersDraft: PassengerDraft[];
  sameAsContact: boolean;
  bookingNotes: string;
  paymentMethod: PaymentMethod;
  paymentProvider: PaymentProvider;
  latestBookingResponse: CreateOnlineBookingResponse | null;
  latestItineraryResponse: CreateItineraryResponse | null;
  savedItineraries: ItineraryDetail[];
  recentSearches: RecentSearch[];
  savedBookings: OnlineBookingDetail[];
  pendingReturn: PendingReturn | null;

  setSelectedTrip: (trip: OnlineTrip, pax: number, mode?: CheckoutMode) => void;
  setSelectedConnection: (
    connection: TripConnection,
    pax: number,
    mode?: CheckoutMode
  ) => void;
  setActiveConnectionLeg: (leg: 1 | 2) => void;
  toggleConnectionSeat: (leg: 1 | 2, seatNumber: string) => void;
  /** Restore trip after refresh without wiping selected seats / pax. */
  restoreSelectedTrip: (trip: OnlineTrip) => void;
  setPassengerCount: (pax: number) => void;
  setSegment: (
    boardingStopId: string | null,
    alightingStopId: string | null,
    segmentPriceMinor: number | null
  ) => void;
  toggleSeat: (seatNumber: string) => void;
  /** Seat that will be dropped if selecting while already at pax capacity. */
  peekSeatToDisplace: () => string | null;
  ensureSoftHoldHolderId: () => string;
  clearSeats: () => void;
  startHoldTimer: (holdMinutes?: number) => void;
  /** Persist a server pending hold (seats show as reserved for others). */
  setSeatHold: (opts: {
    response: CreateOnlineBookingResponse;
    holdContact: string;
  }) => void;
  clearSeatHold: () => void;
  setHoldContact: (contact: string | null) => void;
  setCheckoutMode: (mode: CheckoutMode) => void;
  setCustomer: (customer: OnlineCustomerInput) => void;
  setPassengersDraft: (
    passengers: PassengerDraft[],
    opts?: { sameAsContact?: boolean; notes?: string }
  ) => void;
  setPaymentSelection: (method: PaymentMethod, provider: PaymentProvider) => void;
  setLatestBookingResponse: (response: CreateOnlineBookingResponse) => void;
  setLatestItineraryResponse: (response: CreateItineraryResponse) => void;
  upsertSavedBooking: (booking: OnlineBookingDetail) => void;
  addRecentSearch: (search: RecentSearch) => void;
  setPendingReturn: (pendingReturn: PendingReturn | null) => void;
  resetFlow: () => void;
}

/** Matches Redis soft-hold TTL in core SeatSoftHoldService (20 min). */
const DEFAULT_HOLD_MINUTES = 20;

function defaultStops(trip: OnlineTrip) {
  const stops = trip.stops ?? [];
  return {
    boardingStopId: routeStopId(stops[0]?.id) ?? null,
    alightingStopId:
      routeStopId(stops[stops.length - 1]?.id) ?? null,
  };
}

export const useBookingStore = create<BookingState>()(
  persist(
    (set, get) => ({
      selectedTrip: null,
      selectedConnection: null,
      activeConnectionLeg: 1,
      leg1Seats: [],
      leg2Seats: [],
      passengerCount: 1,
      selectedSeats: [],
      boardingStopId: null,
      alightingStopId: null,
      segmentPriceMinor: null,
      holdExpiresAt: null,
      softHoldHolderId: null,
      holdContact: null,
      idempotencyKey: null,
      checkoutMode: "book",
      customer: null,
      passengersDraft: [],
      sameAsContact: true,
      bookingNotes: "",
      paymentMethod: "mobile_money",
      paymentProvider: "mtn_momo",
      latestBookingResponse: null,
      latestItineraryResponse: null,
      savedItineraries: [],
      recentSearches: [],
      savedBookings: [],
      pendingReturn: null,

      setSelectedTrip: (trip, pax, mode = "book") =>
        set({
          selectedTrip: trip,
          selectedConnection: null,
          activeConnectionLeg: 1,
          leg1Seats: [],
          leg2Seats: [],
          passengerCount: Math.max(1, pax),
          selectedSeats: [],
          passengersDraft: [],
          bookingNotes: "",
          sameAsContact: true,
          ...defaultStops(trip),
          segmentPriceMinor: trip.priceMinor,
          holdExpiresAt: null,
          idempotencyKey: generateIdempotencyKey(),
          checkoutMode: mode,
        }),

      setSelectedConnection: (connection, pax, mode = "book") =>
        set({
          selectedConnection: connection,
          selectedTrip: null,
          activeConnectionLeg: 1,
          leg1Seats: [],
          leg2Seats: [],
          passengerCount: Math.max(1, pax),
          selectedSeats: [],
          passengersDraft: [],
          bookingNotes: "",
          sameAsContact: true,
          boardingStopId: null,
          alightingStopId: null,
          segmentPriceMinor: connection.grandTotalMinor,
          holdExpiresAt: null,
          idempotencyKey: generateIdempotencyKey(),
          checkoutMode: mode,
        }),

      setActiveConnectionLeg: (leg) => set({ activeConnectionLeg: leg }),

      toggleConnectionSeat: (leg, seatNumber) => {
        const { passengerCount, leg1Seats, leg2Seats } = get();
        const key = leg === 1 ? "leg1Seats" : "leg2Seats";
        const current = leg === 1 ? leg1Seats : leg2Seats;
        const normalized = seatNumber.toUpperCase();
        let next: string[];
        if (current.includes(normalized)) {
          next = current.filter((s) => s !== normalized);
        } else if (current.length >= passengerCount) {
          next = [...current.slice(1), normalized];
        } else {
          next = [...current, normalized];
        }
        set({ [key]: next });
      },

      restoreSelectedTrip: (trip) => {
        const state = get();
        const stops = defaultStops(trip);
        set({
          selectedTrip: trip,
          boardingStopId:
            routeStopId(state.boardingStopId) ?? stops.boardingStopId,
          alightingStopId:
            routeStopId(state.alightingStopId) ?? stops.alightingStopId,
          segmentPriceMinor: state.segmentPriceMinor ?? trip.priceMinor,
          idempotencyKey: state.idempotencyKey ?? generateIdempotencyKey(),
        });
      },

      setPassengerCount: (pax) => {
        const next = Math.max(1, pax);
        const { selectedSeats } = get();
        set({
          passengerCount: next,
          selectedSeats:
            selectedSeats.length > next
              ? selectedSeats.slice(0, next)
              : selectedSeats,
        });
      },

      setSegment: (boardingStopId, alightingStopId, segmentPriceMinor) =>
        set({ boardingStopId, alightingStopId, segmentPriceMinor }),

      /**
       * Local seat pick. Soft-hold over `/live` is requested by the seat map
       * before/around this toggle.
       */
      toggleSeat: (seatNumber) => {
        const { selectedSeats, passengerCount } = get();
        const normalized = seatNumber.toUpperCase();
        if (selectedSeats.includes(normalized)) {
          set({
            selectedSeats: selectedSeats.filter((s) => s !== normalized),
          });
          return;
        }
        if (selectedSeats.length >= passengerCount) {
          set({
            selectedSeats: [...selectedSeats.slice(1), normalized],
          });
          return;
        }
        set({ selectedSeats: [...selectedSeats, normalized] });
      },

      peekSeatToDisplace: () => {
        const { selectedSeats, passengerCount } = get();
        if (selectedSeats.length < passengerCount) return null;
        return selectedSeats[0] ?? null;
      },

      ensureSoftHoldHolderId: () => {
        const existing = get().softHoldHolderId;
        if (existing) return existing;
        const id =
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `hold-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        set({ softHoldHolderId: id });
        return id;
      },

      clearSeats: () =>
        set({ selectedSeats: [], holdExpiresAt: null, holdContact: null }),

      /** Client countdown fallback when a server hold could not be created. */
      startHoldTimer: (holdMinutes = DEFAULT_HOLD_MINUTES) =>
        set({
          holdExpiresAt: Date.now() + holdMinutes * 60 * 1000,
          idempotencyKey: get().idempotencyKey ?? generateIdempotencyKey(),
        }),

      setSeatHold: ({ response, holdContact }) => {
        const expiresAt = response.booking.expiresAt
          ? new Date(response.booking.expiresAt).getTime()
          : Date.now() + DEFAULT_HOLD_MINUTES * 60 * 1000;
        set((state) => ({
          latestBookingResponse: response,
          holdContact,
          holdExpiresAt: expiresAt,
          pendingReturn: trackRoundTrip(
            state.pendingReturn,
            response.booking,
            holdContact
          ),
          savedBookings: [
            response.booking,
            ...state.savedBookings.filter(
              (b) => b.reference !== response.booking.reference
            ),
          ].slice(0, 10),
        }));
      },

      clearSeatHold: () =>
        set({
          latestBookingResponse: null,
          holdContact: null,
          holdExpiresAt: null,
          idempotencyKey: generateIdempotencyKey(),
        }),

      setHoldContact: (holdContact) => set({ holdContact }),

      setCheckoutMode: (checkoutMode) => set({ checkoutMode }),

      setCustomer: (customer) => set({ customer }),

      setPassengersDraft: (passengers, opts) =>
        set({
          passengersDraft: passengers,
          ...(opts?.sameAsContact !== undefined
            ? { sameAsContact: opts.sameAsContact }
            : {}),
          ...(opts?.notes !== undefined ? { bookingNotes: opts.notes } : {}),
        }),

      setPaymentSelection: (paymentMethod, paymentProvider) =>
        set({ paymentMethod, paymentProvider }),

      setLatestBookingResponse: (response) =>
        set((state) => ({
          latestBookingResponse: response,
          idempotencyKey: generateIdempotencyKey(),
          pendingReturn: trackRoundTrip(
            state.pendingReturn,
            response.booking,
            response.booking.customer?.phone ||
              response.booking.customer?.email ||
              state.holdContact
          ),
          savedBookings: [
            response.booking,
            ...state.savedBookings.filter(
              (b) => b.reference !== response.booking.reference
            ),
          ].slice(0, 10),
        })),

      setLatestItineraryResponse: (response) =>
        set((state) => ({
          latestItineraryResponse: response,
          idempotencyKey: generateIdempotencyKey(),
          pendingReturn:
            state.pendingReturn?.outboundTripIds?.length &&
            state.pendingReturn.outboundTripIds.length > 1 &&
            !state.pendingReturn.outbound
              ? {
                  ...state.pendingReturn,
                  outbound: {
                    kind: "itinerary",
                    reference: response.itinerary.reference,
                    contact:
                      state.customer?.phone || state.customer?.email || null,
                  },
                }
              : state.pendingReturn,
          savedItineraries: [
            response.itinerary,
            ...state.savedItineraries.filter(
              (i) => i.reference !== response.itinerary.reference
            ),
          ].slice(0, 10),
        })),

      upsertSavedBooking: (booking) =>
        set((state) => ({
          pendingReturn: trackRoundTrip(
            state.pendingReturn,
            booking,
            booking.customer?.phone || booking.customer?.email || null
          ),
          savedBookings: [
            booking,
            ...state.savedBookings.filter((b) => b.reference !== booking.reference),
          ].slice(0, 10),
          latestBookingResponse:
            state.latestBookingResponse?.booking.reference === booking.reference
              ? { ...state.latestBookingResponse, booking }
              : state.latestBookingResponse,
        })),

      addRecentSearch: (search) =>
        set((state) => ({
          recentSearches: [
            search,
            ...state.recentSearches.filter(
              (s) => !(s.from === search.from && s.to === search.to)
            ),
          ].slice(0, 4),
        })),

      setPendingReturn: (pendingReturn) => set({ pendingReturn }),

      resetFlow: () =>
        set({
          selectedTrip: null,
          selectedConnection: null,
          activeConnectionLeg: 1,
          leg1Seats: [],
          leg2Seats: [],
          selectedSeats: [],
          passengersDraft: [],
          bookingNotes: "",
          sameAsContact: true,
          passengerCount: 1,
          boardingStopId: null,
          alightingStopId: null,
          segmentPriceMinor: null,
          holdExpiresAt: null,
          holdContact: null,
          latestBookingResponse: null,
          idempotencyKey: null,
          checkoutMode: "book",
        }),
    }),
    {
      name: "goyangi-online-booking-store",
      partialize: (state) => ({
        recentSearches: state.recentSearches,
        savedBookings: state.savedBookings,
        pendingReturn: state.pendingReturn,
        savedItineraries: state.savedItineraries,
        customer: state.customer,
        passengersDraft: state.passengersDraft,
        sameAsContact: state.sameAsContact,
        bookingNotes: state.bookingNotes,
        latestBookingResponse: state.latestBookingResponse,
        latestItineraryResponse: state.latestItineraryResponse,
        selectedTrip: state.selectedTrip,
        selectedConnection: state.selectedConnection,
        activeConnectionLeg: state.activeConnectionLeg,
        leg1Seats: state.leg1Seats,
        leg2Seats: state.leg2Seats,
        selectedSeats: state.selectedSeats,
        passengerCount: state.passengerCount,
        boardingStopId: state.boardingStopId,
        alightingStopId: state.alightingStopId,
        segmentPriceMinor: state.segmentPriceMinor,
        holdExpiresAt: state.holdExpiresAt,
        softHoldHolderId: state.softHoldHolderId,
        holdContact: state.holdContact,
        idempotencyKey: state.idempotencyKey,
        checkoutMode: state.checkoutMode,
        paymentMethod: state.paymentMethod,
        paymentProvider: state.paymentProvider,
      }),
    }
  )
);
