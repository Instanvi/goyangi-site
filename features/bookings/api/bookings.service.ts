import { coreApi, extractApiErrorMessage } from "@/lib/client-api";
import type {
  ApiSuccessResponse,
  CancelOnlineBookingInput,
  CreateOnlineBookingInput,
  CreateOnlineBookingResponse,
  OnlineBookingDetail,
} from "@/lib/types";

/**
 * POST /api/v1/online/bookings — direct booking or hold (omit payment).
 */
export async function createOnlineBooking(
  input: CreateOnlineBookingInput
): Promise<CreateOnlineBookingResponse> {
  try {
    const res = await coreApi.post<
      ApiSuccessResponse<CreateOnlineBookingResponse>
    >("/online/bookings", input);
    return res.data.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not complete your booking.")
    );
  }
}

/**
 * GET /api/v1/online/bookings/:reference?contact=
 */
export async function lookupOnlineBooking(
  reference: string,
  contact?: string
): Promise<OnlineBookingDetail | null> {
  const ref = reference.trim().toUpperCase();
  if (!ref) return null;
  try {
    const res = await coreApi.get<ApiSuccessResponse<OnlineBookingDetail>>(
      `/online/bookings/${encodeURIComponent(ref)}`,
      {
        params: contact?.trim() ? { contact: contact.trim() } : undefined,
      }
    );
    return res.data.data ?? null;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(
        error,
        "Booking not found or contact does not match."
      )
    );
  }
}

/**
 * POST /api/v1/online/bookings/:reference/cancel
 */
export async function cancelOnlineBooking(
  reference: string,
  input: CancelOnlineBookingInput
): Promise<OnlineBookingDetail> {
  const ref = reference.trim().toUpperCase();
  try {
    const res = await coreApi.post<ApiSuccessResponse<OnlineBookingDetail>>(
      `/online/bookings/${encodeURIComponent(ref)}/cancel`,
      input
    );
    return res.data.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not cancel this booking.")
    );
  }
}

export const bookingsService = {
  create: createOnlineBooking,
  lookup: lookupOnlineBooking,
  cancel: cancelOnlineBooking,
};
