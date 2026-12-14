"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CancelOnlineBookingInput,
  CreateOnlineBookingInput,
} from "@/lib/types";
import {
  cancelOnlineBooking,
  createOnlineBooking,
  lookupOnlineBooking,
} from "../api/bookings.service";

export const BOOKING_KEYS = {
  all: ["bookings"] as const,
  detail: (reference: string, contact?: string) =>
    ["bookings", "detail", reference, contact ?? ""] as const,
};

export function useCreateOnlineBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOnlineBookingInput) => createOnlineBooking(input),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: BOOKING_KEYS.all });
      if (data.booking?.reference) {
        void queryClient.setQueryData(
          BOOKING_KEYS.detail(data.booking.reference),
          data.booking
        );
      }
    },
  });
}

export function useLookupOnlineBooking(
  reference: string | null,
  contact?: string,
  options?: { refetchInterval?: number | false; enabled?: boolean }
) {
  return useQuery({
    queryKey: BOOKING_KEYS.detail(reference ?? "", contact),
    queryFn: () => lookupOnlineBooking(reference!, contact),
    enabled: (options?.enabled ?? true) && Boolean(reference),
    refetchInterval: options?.refetchInterval,
  });
}

export function useCancelOnlineBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      reference,
      input,
    }: {
      reference: string;
      input: CancelOnlineBookingInput;
    }) => cancelOnlineBooking(reference, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BOOKING_KEYS.all });
    },
  });
}
