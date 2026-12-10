"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Booking, Passenger, PaymentMethod, Trip } from "@/lib/types";

export interface RecentSearch {
  from: string;
  fromName: string;
  to: string;
  toName: string;
  date: string;
  pax: number;
}

interface BookingState {
  selectedTrip: Trip | null;
  passengerCount: number;
  selectedSeats: string[];
  holdExpiresAt: number | null;
  passenger: Passenger | null;
  paymentMethod: PaymentMethod;
  latestBooking: Booking | null;
  recentSearches: RecentSearch[];
  savedBookings: Booking[];

  setSelectedTrip: (trip: Trip, pax: number) => void;
  toggleSeat: (seatNumber: string) => void;
  clearSeats: () => void;
  startHoldTimer: () => void;
  setPassenger: (passenger: Passenger) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setLatestBooking: (booking: Booking) => void;
  addRecentSearch: (search: RecentSearch) => void;
  resetFlow: () => void;
}

const HOLD_DURATION_MS = 10 * 60 * 1000; // 10 minutes

export const useBookingStore = create<BookingState>()(
  persist(
    (set, get) => ({
      selectedTrip: null,
      passengerCount: 1,
      selectedSeats: [],
      holdExpiresAt: null,
      passenger: null,
      paymentMethod: "mtn_momo",
      latestBooking: null,
      recentSearches: [],
      savedBookings: [],

      setSelectedTrip: (trip, pax) =>
        set({
          selectedTrip: trip,
          passengerCount: Math.max(1, pax),
          selectedSeats: [],
          holdExpiresAt: null,
        }),

      toggleSeat: (seatNumber) => {
        const { selectedSeats, passengerCount } = get();
        if (selectedSeats.includes(seatNumber)) {
          set({
            selectedSeats: selectedSeats.filter((s) => s !== seatNumber),
          });
          return;
        }
        if (selectedSeats.length >= passengerCount) {
          // Replace oldest seat if user taps another when full
          set({
            selectedSeats: [...selectedSeats.slice(1), seatNumber],
          });
          return;
        }
        set({ selectedSeats: [...selectedSeats, seatNumber] });
      },

      clearSeats: () => set({ selectedSeats: [], holdExpiresAt: null }),

      startHoldTimer: () =>
        set({ holdExpiresAt: Date.now() + HOLD_DURATION_MS }),

      setPassenger: (passenger) => set({ passenger }),

      setPaymentMethod: (paymentMethod) => set({ paymentMethod }),

      setLatestBooking: (booking) =>
        set((state) => ({
          latestBooking: booking,
          savedBookings: [
            booking,
            ...state.savedBookings.filter((b) => b.code !== booking.code),
          ].slice(0, 10),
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
          holdExpiresAt: null,
        }),
    }),
    {
      name: "bayline-booking-store",
      partialize: (state) => ({
        recentSearches: state.recentSearches,
        savedBookings: state.savedBookings,
        passenger: state.passenger,
        latestBooking: state.latestBooking,
      }),
    }
  )
);
