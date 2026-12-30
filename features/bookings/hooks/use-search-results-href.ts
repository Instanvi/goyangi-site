"use client";

import { useLocale } from "next-intl";
import { searchResultsHref } from "@/features/bookings/lib/search-results-href";
import type { OnlineTrip } from "@/lib/types";
import type { TripConnection } from "@/features/trips/types";
import { useBookingStore } from "@/store/booking";

/** Results page for the trip currently being booked. */
export function useSearchResultsHref(override?: {
  trip?: OnlineTrip | null;
  connection?: TripConnection | null;
}) {
  const locale = useLocale();
  const selectedTrip = useBookingStore((s) => s.selectedTrip);
  const selectedConnection = useBookingStore((s) => s.selectedConnection);
  const passengerCount = useBookingStore((s) => s.passengerCount);
  const pendingReturn = useBookingStore((s) => s.pendingReturn);

  return searchResultsHref(locale, {
    trip: override && "trip" in override ? override.trip : selectedTrip,
    connection:
      override && "connection" in override
        ? override.connection
        : selectedConnection,
    passengerCount,
    pendingReturn,
  });
}
