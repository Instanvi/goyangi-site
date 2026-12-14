import { coreApi } from "@/lib/client-api";
import type { ApiPaginatedResponse, ApiSuccessResponse, Operator } from "@/lib/types";

function mapOperator(row: Record<string, unknown>): Operator | null {
  const name = String(row.name ?? "");
  const slug = String(row.slug ?? "");
  const id = String(row.id ?? slug);
  const logoRaw = row.logo;
  const logo =
    typeof logoRaw === "string" && logoRaw.trim() ? logoRaw.trim() : null;
  if (!id || !name) return null;
  return {
    id,
    name,
    slug,
    logo,
    allowOnlineReservations: Boolean(row.allowOnlineReservations),
  };
}

/** GET /api/v1/online/organizations */
export async function listOrganizations(params?: {
  q?: string;
  page?: number;
  limit?: number;
}): Promise<Operator[]> {
  try {
    const res = await coreApi.get<ApiPaginatedResponse<Record<string, unknown>>>(
      "/online/organizations",
      {
        params: {
          q: params?.q,
          page: params?.page ?? 1,
          limit: params?.limit ?? 100,
        },
      }
    );
    const rows = Array.isArray(res.data?.data) ? res.data.data : [];
    return rows
      .map(mapOperator)
      .filter((op): op is Operator => Boolean(op?.allowOnlineReservations));
  } catch {
    return [];
  }
}

/** GET /api/v1/online/organizations/:idOrSlug */
export async function getOrganization(
  idOrSlug: string
): Promise<Operator | null> {
  try {
    const res = await coreApi.get<ApiSuccessResponse<Record<string, unknown>>>(
      `/online/organizations/${encodeURIComponent(idOrSlug)}`
    );
    return mapOperator(res.data.data ?? {});
  } catch {
    return null;
  }
}

export const organizationsService = {
  list: listOrganizations,
  get: getOrganization,
};
