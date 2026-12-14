"use client";

import { useSyncExternalStore } from "react";
import { useBookingStore } from "@/store/booking";

/**
 * True once Zustand persist has finished rehydrating.
 * Prefer this over a useEffect + local hydrated flag.
 */
export function useBookingStoreHydrated(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      if (useBookingStore.persist.hasHydrated()) {
        return () => {};
      }
      return useBookingStore.persist.onFinishHydration(onStoreChange);
    },
    () => useBookingStore.persist.hasHydrated(),
    () => false
  );
}
