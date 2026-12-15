import { coreApi } from "@/lib/client-api";
import type { AmenityCatalogItem, ApiSuccessResponse } from "@/lib/types";

function mapAmenity(row: Record<string, unknown>): AmenityCatalogItem | null {
  const code = String(row.code ?? "")
    .trim()
    .toLowerCase();
  if (!code) return null;
  return {
    id: String(row.id ?? code),
    code,
    nameEn: String(row.nameEn ?? row.name_en ?? code),
    nameFr: String(row.nameFr ?? row.name_fr ?? code),
    iconKey: String(row.iconKey ?? row.icon_key ?? "generic"),
    sortOrder: Number(row.sortOrder ?? row.sort_order ?? 0),
  };
}

/** GET /api/v1/online/amenities — platform amenity catalog. */
export async function listAmenities(): Promise<AmenityCatalogItem[]> {
  try {
    const res = await coreApi.get<
      ApiSuccessResponse<Array<Record<string, unknown>>>
    >("/online/amenities");
    const rows = Array.isArray(res.data?.data) ? res.data.data : [];
    return rows
      .map(mapAmenity)
      .filter((a): a is AmenityCatalogItem => Boolean(a))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));
  } catch {
    return [];
  }
}

export const amenitiesService = {
  list: listAmenities,
};
