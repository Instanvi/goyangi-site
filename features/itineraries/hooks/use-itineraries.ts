"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelItinerary,
  confirmItinerary,
  createItinerary,
  lookupItinerary,
} from "../api/itineraries.service";
import type {
  CancelItineraryInput,
  ConfirmItineraryInput,
  CreateItineraryInput,
} from "../types";

export const ITINERARY_KEYS = {
  all: ["itineraries"] as const,
  detail: (reference: string, contact?: string) =>
    ["itineraries", "detail", reference, contact ?? ""] as const,
};

export function useCreateItinerary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateItineraryInput) => createItinerary(input),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ITINERARY_KEYS.all });
      const ref = data.itinerary?.reference;
      if (ref) {
        void queryClient.setQueryData(ITINERARY_KEYS.detail(ref), data.itinerary);
      }
    },
  });
}

export function useLookupItinerary(
  reference: string | null,
  contact?: string,
  options?: { refetchInterval?: number | false; enabled?: boolean }
) {
  return useQuery({
    queryKey: ITINERARY_KEYS.detail(reference ?? "", contact),
    queryFn: () => lookupItinerary(reference!, contact),
    enabled: (options?.enabled ?? true) && Boolean(reference),
    refetchInterval: options?.refetchInterval,
  });
}

export function useConfirmItinerary() {
  return useMutation({
    mutationFn: ({
      reference,
      input,
    }: {
      reference: string;
      input: ConfirmItineraryInput;
    }) => confirmItinerary(reference, input),
  });
}

export function useCancelItinerary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      reference,
      input,
    }: {
      reference: string;
      input: CancelItineraryInput;
    }) => cancelItinerary(reference, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ITINERARY_KEYS.all });
    },
  });
}
