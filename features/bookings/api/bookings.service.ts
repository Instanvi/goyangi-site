import {
  BOOKING_TIMEOUT_MS,
  coreApi,
  extractApiErrorMessage,
} from "@/lib/client-api";
import type {
  ApiSuccessResponse,
  CancelOnlineBookingInput,
  ConfirmOnlineReservationInput,
  CreateOnlineBookingInput,
  CreateOnlineBookingResponse,
  OnlineBookingDetail,
  OnlineBookingVerifyResult,
  UpdateOnlinePendingBookingInput,
} from "@/lib/types";

export interface CancellationQuote {
  refundMinor: number;
  feeMinor: number;
  canCancel: boolean;
  blockedReason: string | null;
  blockedMessage: string | null;
  changeFeeMinor: number;
  serviceFeeMinor: number;
}

interface CoreCancellationQuote {
  refundMinor: number;
  agencyFeeMinor: number;
  canCancel?: boolean;
  blockedReason?: string | null;
  reasonIfBlocked?: string | null;
  nonRefundableChangeFeeMinor?: number;
  nonRefundableServiceFeeMinor?: number;
}

/**
 * POST /api/v1/online/bookings — direct booking or hold (omit payment / mode=reserve).
 */
export async function createOnlineBooking(
  input: CreateOnlineBookingInput
): Promise<CreateOnlineBookingResponse> {
  try {
    const res = await coreApi.post<
      ApiSuccessResponse<CreateOnlineBookingResponse>
    >("/online/bookings", input, { timeout: BOOKING_TIMEOUT_MS });
    return res.data.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not complete your booking.")
    );
  }
}

/**
 * PATCH /api/v1/online/bookings/:reference — update details on a pending hold.
 */
export async function updateOnlinePendingBooking(
  reference: string,
  input: UpdateOnlinePendingBookingInput
): Promise<OnlineBookingDetail> {
  const ref = reference.trim().toUpperCase();
  try {
    const res = await coreApi.patch<ApiSuccessResponse<OnlineBookingDetail>>(
      `/online/bookings/${encodeURIComponent(ref)}`,
      input,
      { timeout: BOOKING_TIMEOUT_MS }
    );
    return res.data.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not update your reservation.")
    );
  }
}

/**
 * POST /api/v1/online/bookings/:reference/confirm — pay a pending hold.
 */
export async function confirmOnlineReservation(
  reference: string,
  input: ConfirmOnlineReservationInput
): Promise<CreateOnlineBookingResponse> {
  const ref = reference.trim().toUpperCase();
  try {
    const res = await coreApi.post<
      ApiSuccessResponse<CreateOnlineBookingResponse>
    >(`/online/bookings/${encodeURIComponent(ref)}/confirm`, input, {
      timeout: BOOKING_TIMEOUT_MS,
    });
    return res.data.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not confirm your reservation.")
    );
  }
}

/**
 * GET /api/v1/online/bookings/verify?code= — BK- or TKT-, no contact.
 */
export async function verifyOnlineBookingCode(
  code: string
): Promise<OnlineBookingVerifyResult> {
  const normalized = code.trim().toUpperCase();
  try {
    const res = await coreApi.get<ApiSuccessResponse<OnlineBookingVerifyResult>>(
      "/online/bookings/verify",
      { params: { code: normalized } }
    );
    return res.data.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not verify this code.")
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
        timeout: BOOKING_TIMEOUT_MS,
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
 * GET /api/v1/online/bookings/:reference/cancellation-quote — what the passenger gets back.
 */
export async function getCancellationQuote(
  reference: string,
  contact: string,
  ticketIds?: string[]
): Promise<CancellationQuote> {
  const isItinerary = reference.startsWith("IT-");
  try {
    const res = await coreApi.get<
      ApiSuccessResponse<{
        quote?: CoreCancellationQuote;
        totalRefundMinor?: number;
        totalAgencyFeeMinor?: number;
      }>
    >(
      `/online/${isItinerary ? "itineraries" : "bookings"}/${encodeURIComponent(reference)}/cancellation-quote`,
      {
        params: {
          contact,
          ...(ticketIds?.length && !isItinerary ? { ticketIds: ticketIds.join(",") } : {}),
        },
      }
    );
    const { quote, totalRefundMinor, totalAgencyFeeMinor } = res.data.data;
    return {
      refundMinor: quote?.refundMinor ?? totalRefundMinor ?? 0,
      feeMinor: quote?.agencyFeeMinor ?? totalAgencyFeeMinor ?? 0,
      canCancel: quote?.canCancel ?? true,
      blockedReason: quote?.blockedReason ?? null,
      blockedMessage: quote?.reasonIfBlocked ?? null,
      changeFeeMinor: quote?.nonRefundableChangeFeeMinor ?? 0,
      serviceFeeMinor: quote?.nonRefundableServiceFeeMinor ?? 0,
    };
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not calculate the refund.")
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
      input,
      { timeout: BOOKING_TIMEOUT_MS }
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
  updatePending: updateOnlinePendingBooking,
  confirm: confirmOnlineReservation,
  lookup: lookupOnlineBooking,
  verify: verifyOnlineBookingCode,
  cancel: cancelOnlineBooking,
};
