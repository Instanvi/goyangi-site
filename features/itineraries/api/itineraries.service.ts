import {
  BOOKING_TIMEOUT_MS,
  coreApi,
  extractApiErrorMessage,
} from "@/lib/client-api";
import type { ApiSuccessResponse } from "@/lib/types";
import type {
  CancelItineraryInput,
  ConfirmItineraryInput,
  CreateItineraryInput,
  CreateItineraryResponse,
  ItineraryDetail,
} from "../types";

/**
 * POST /api/v1/online/itineraries — interconnect book | reserve
 * (client-app-interconnection-api.md §3.4).
 */
export async function createItinerary(
  input: CreateItineraryInput
): Promise<CreateItineraryResponse> {
  try {
    const res = await coreApi.post<ApiSuccessResponse<CreateItineraryResponse>>(
      "/online/itineraries",
      input,
      { timeout: BOOKING_TIMEOUT_MS }
    );
    return res.data.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not create this connecting journey.")
    );
  }
}

/**
 * GET /api/v1/online/itineraries/:reference?contact=
 */
export async function lookupItinerary(
  reference: string,
  contact?: string
): Promise<ItineraryDetail | null> {
  const ref = reference.trim().toUpperCase();
  if (!ref) return null;
  try {
    const res = await coreApi.get<
      ApiSuccessResponse<ItineraryDetail | { itinerary: ItineraryDetail }>
    >(`/online/itineraries/${encodeURIComponent(ref)}`, {
      params: contact?.trim() ? { contact: contact.trim() } : undefined,
      timeout: BOOKING_TIMEOUT_MS,
    });
    const data = res.data.data;
    if (data && typeof data === "object" && "itinerary" in data) {
      return (data as { itinerary: ItineraryDetail }).itinerary;
    }
    return (data as ItineraryDetail) ?? null;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(
        error,
        "Itinerary not found or contact does not match."
      )
    );
  }
}

/**
 * POST /api/v1/online/itineraries/:reference/confirm
 */
export async function confirmItinerary(
  reference: string,
  input: ConfirmItineraryInput
): Promise<CreateItineraryResponse> {
  const ref = reference.trim().toUpperCase();
  try {
    const res = await coreApi.post<ApiSuccessResponse<CreateItineraryResponse>>(
      `/online/itineraries/${encodeURIComponent(ref)}/confirm`,
      input,
      { timeout: BOOKING_TIMEOUT_MS }
    );
    return res.data.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not confirm payment for this itinerary.")
    );
  }
}

/**
 * POST /api/v1/online/itineraries/:reference/cancel
 */
export async function cancelItinerary(
  reference: string,
  input: CancelItineraryInput
): Promise<ItineraryDetail> {
  const ref = reference.trim().toUpperCase();
  try {
    const res = await coreApi.post<
      ApiSuccessResponse<ItineraryDetail | { itinerary: ItineraryDetail }>
    >(`/online/itineraries/${encodeURIComponent(ref)}/cancel`, input, {
      timeout: BOOKING_TIMEOUT_MS,
    });
    const data = res.data.data;
    if (data && typeof data === "object" && "itinerary" in data) {
      return (data as { itinerary: ItineraryDetail }).itinerary;
    }
    return data as ItineraryDetail;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not cancel this itinerary.")
    );
  }
}

export const itinerariesService = {
  create: createItinerary,
  lookup: lookupItinerary,
  confirm: confirmItinerary,
  cancel: cancelItinerary,
};
