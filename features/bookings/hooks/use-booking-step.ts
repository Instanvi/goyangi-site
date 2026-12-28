"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { getTripSeats } from "@/features/seats/api/seats.service";
import { getTripById } from "@/features/trips/api/trips.service";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import { useBookingStore } from "@/store/booking";

export function checkoutSeatMapQuery(tripId: string | undefined) {
  return {
    queryKey: ["trip-seats-checkout", tripId],
    queryFn: () => getTripSeats(tripId!),
    enabled: Boolean(tripId),
    staleTime: 60_000,
  };
}

export function useHoldExpiry() {
  const holdExpiresAt = useBookingStore((s) => s.holdExpiresAt);
  const [holdExpired, setHoldExpired] = useState(false);
  const markHoldExpired = useCallback(() => setHoldExpired(true), []);
  return { holdExpiresAt, holdExpired, markHoldExpired };
}

export function seatsHref(locale: string, tripId: string, passengerCount: number) {
  return `/${locale}/booking/${tripId}/seats?pax=${Math.max(1, passengerCount)}`;
}

/** Shared setup for the steps after seat selection on a single trip. */
export function useBookingStep(tripId: string) {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const router = useRouter();
  const hydrated = useBookingStoreHydrated();
  const hold = useHoldExpiry();
  const selectedTripId = useBookingStore((s) => s.selectedTrip?.id);
  const seatCount = useBookingStore((s) => s.selectedSeats.length);
  const passengerCount = useBookingStore((s) => s.passengerCount);
  const restoreSelectedTrip = useBookingStore((s) => s.restoreSelectedTrip);
  const startHoldTimer = useBookingStore((s) => s.startHoldTimer);
  const holdStartedRef = useRef(false);
  const tripFetchRef = useRef<string | null>(null);
  const { data: seatMap } = useQuery(checkoutSeatMapQuery(tripId));
  const backToSeatsHref = seatsHref(locale, tripId, passengerCount);

  useEffect(() => {
    if (!hydrated) return;
    if (selectedTripId === tripId) return;
    if (tripFetchRef.current === tripId) return;
    tripFetchRef.current = tripId;
    void getTripById(tripId).then((trip) => {
      if (trip) restoreSelectedTrip(trip);
    });
  }, [hydrated, selectedTripId, tripId, restoreSelectedTrip]);

  useEffect(() => {
    if (!hydrated || holdStartedRef.current) return;
    holdStartedRef.current = true;
    if (!hold.holdExpiresAt) startHoldTimer();
  }, [hydrated, hold.holdExpiresAt, startHoldTimer]);

  useEffect(() => {
    if (!hydrated || seatCount > 0) return;
    toast.error(t("selectSeatsFirst"));
    router.replace(backToSeatsHref);
  }, [hydrated, seatCount, backToSeatsHref, router, t]);

  return { ...hold, hydrated, seatMap, seatsHref: backToSeatsHref };
}
