import { coreApi } from "@/lib/client-api";
import type { ApiSuccessResponse } from "@/lib/types";
import type { MyReview, Review, ReviewableTrip } from "./types";

async function get<T>(url: string, params?: object): Promise<T> {
  const { data } = await coreApi.get<ApiSuccessResponse<T>>(url, { params });
  return data.data;
}

export const reviewsService = {
  recent: (limit: number) => get<Review[]>("/online/reviews/recent", { limit }),
  forAgency: (organizationId: string, limit: number) =>
    get<Review[]>(`/online/organizations/${encodeURIComponent(organizationId)}/reviews`, { limit }),
  mine: () => get<MyReview[]>("/account/reviews"),
  pending: () => get<ReviewableTrip[]>("/account/reviews/pending"),
  create: (payload: { tripId: string; rating: number; comment?: string }) =>
    coreApi.post("/account/reviews", payload),
};
