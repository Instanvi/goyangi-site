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
import { generateIdempotencyKey, routeStopId } from "@/lib/utils";

export interface RecentSearch {
  from: string;
  fromName: string;
  to: string;
  toName: string;
  date: string;
  pax: number;
}

interface BookingState {
  selectedTrip: OnlineTrip | null;
  passengerCount: number;
  selectedSeats: string[];
  boardingStopId: string | null;
  alightingStopId: string | null;
  segmentPriceMinor: number | null;
  holdExpiresAt: number | null;
  idempotencyKey: string | null;
  customer: OnlineCustomerInput | null;
  paymentMethod: PaymentMethod;
  paymentProvider: PaymentProvider;
  latestBookingResponse: CreateOnlineBookingResponse | null;
  recentSearches: RecentSearch[];
  savedBookings: OnlineBookingDetail[];

  setSelectedTrip: (trip: OnlineTrip, pax: number) => void;
  /** Restore trip after refresh without wiping selected seats / pax. */
  restoreSelectedTrip: (trip: OnlineTrip) => void;
  setPassengerCount: (pax: number) => void;
  setSegment: (
    boardingStopId: string | null,
    alightingStopId: string | null,
    segmentPriceMinor: number | null
  ) => void;
  toggleSeat: (seatNumber: string) => void;
  clearSeats: () => void;
  startHoldTimer: (holdMinutes?: number) => void;
  setCustomer: (customer: OnlineCustomerInput) => void;
  setPaymentSelection: (method: PaymentMethod, provider: PaymentProvider) => void;
  setLatestBookingResponse: (response: CreateOnlineBookingResponse) => void;
  upsertSavedBooking: (booking: OnlineBookingDetail) => void;
  addRecentSearch: (search: RecentSearch) => void;
  resetFlow: () => void;
}

const DEFAULT_HOLD_MINUTES = 15; // Matches backend default holdMinutes: 15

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
      passengerCount: 1,
      selectedSeats: [],
      boardingStopId: null,
      alightingStopId: null,
      segmentPriceMinor: null,
      holdExpiresAt: null,
      idempotencyKey: null,
      customer: null,
      paymentMethod: "mobile_money",
      paymentProvider: "mtn_momo",
      latestBookingResponse: null,
      recentSearches: [],
      savedBookings: [],

      setSelectedTrip: (trip, pax) =>
        set({
          selectedTrip: trip,
          passengerCount: Math.max(1, pax),
          selectedSeats: [],
          ...defaultStops(trip),
          segmentPriceMinor: trip.priceMinor,
          holdExpiresAt: null,
          idempotencyKey: generateIdempotencyKey(),
        }),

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

      clearSeats: () => set({ selectedSeats: [], holdExpiresAt: null }),

      startHoldTimer: (holdMinutes = DEFAULT_HOLD_MINUTES) =>
        set({
          holdExpiresAt: Date.now() + holdMinutes * 60 * 1000,
          idempotencyKey: get().idempotencyKey ?? generateIdempotencyKey(),
        }),

      setCustomer: (customer) => set({ customer }),

      setPaymentSelection: (paymentMethod, paymentProvider) =>
        set({ paymentMethod, paymentProvider }),

      setLatestBookingResponse: (response) =>
        set((state) => ({
          latestBookingResponse: response,
          idempotencyKey: generateIdempotencyKey(),
          savedBookings: [
            response.booking,
            ...state.savedBookings.filter(
              (b) => b.reference !== response.booking.reference
            ),
          ].slice(0, 10),
        })),

      upsertSavedBooking: (booking) =>
        set((state) => ({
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

      resetFlow: () =>
        set({
          selectedTrip: null,
          selectedSeats: [],
          passengerCount: 1,
          boardingStopId: null,
          alightingStopId: null,
          segmentPriceMinor: null,
          holdExpiresAt: null,
          idempotencyKey: null,
        }),
    }),
    {
      name: "goyangi-online-booking-store",
      partialize: (state) => ({
        recentSearches: state.recentSearches,
        savedBookings: state.savedBookings,
        customer: state.customer,
        latestBookingResponse: state.latestBookingResponse,
        selectedTrip: state.selectedTrip,
        selectedSeats: state.selectedSeats,
        passengerCount: state.passengerCount,
        boardingStopId: state.boardingStopId,
        alightingStopId: state.alightingStopId,
        segmentPriceMinor: state.segmentPriceMinor,
        holdExpiresAt: state.holdExpiresAt,
        idempotencyKey: state.idempotencyKey,
        paymentMethod: state.paymentMethod,
        paymentProvider: state.paymentProvider,
      }),
    }
  )
);
