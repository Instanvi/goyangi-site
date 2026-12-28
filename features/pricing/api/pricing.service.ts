import { coreApi, extractApiErrorMessage } from "@/lib/client-api";
import type { ApiSuccessResponse } from "@/lib/types";
import type { ChangePolicy, PricingQuoteInput, PricingQuoteResult } from "../types";

/**
 * POST /api/v1/online/pricing/quote
 * (client-app-interconnection-api.md §3.3).
 */
export async function quoteSeats(
  input: PricingQuoteInput
): Promise<PricingQuoteResult> {
  try {
    const res = await coreApi.post<ApiSuccessResponse<PricingQuoteResult>>(
      "/online/pricing/quote",
      { channel: "online", ...input }
    );
    return res.data.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not quote seat prices.")
    );
  }
}

/** GET /api/v1/online/pricing/change-policy/:organizationId */
export async function getChangePolicy(organizationId: string): Promise<ChangePolicy> {
  const res = await coreApi.get<ApiSuccessResponse<ChangePolicy>>(
    `/online/pricing/change-policy/${encodeURIComponent(organizationId)}`
  );
  return res.data.data;
}

export const pricingService = {
  quoteSeats,
  getChangePolicy,
};
