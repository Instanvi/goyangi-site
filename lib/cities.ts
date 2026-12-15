import type { City } from "@/lib/types";

function normalizeCityQuery(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-");
}

/**
 * Resolve a URL/search param that may be a town UUID, slug, or display name
 * against the live `/towns` directory.
 */
export function findCity(
  cities: City[],
  param?: string | null,
): City | undefined {
  if (!param || cities.length === 0) return undefined;
  const norm = normalizeCityQuery(param);
  const raw = param.trim();
  return cities.find((city) => {
    if (city.id === raw) return true;
    const id = normalizeCityQuery(city.id);
    const slug = normalizeCityQuery(city.slug || "");
    const name = normalizeCityQuery(city.name);
    const nameSlug = normalizeCityQuery(city.name.replace(/\s+/g, "-"));
    return (
      id === norm ||
      slug === norm ||
      name === norm ||
      nameSlug === norm ||
      name.includes(norm)
    );
  });
}

/** Prefer the town slug for URL query params (`?from=douala`). */
export function cityIdForUrl(cities: City[], param?: string | null): string {
  const match = findCity(cities, param);
  if (match?.slug) return match.slug;
  return param?.trim() || "";
}

/** Resolve id/slug/name → city display name for `/online/trips` filters. */
export function cityNameForApi(cities: City[], param?: string | null): string {
  const match = findCity(cities, param);
  if (match) return match.name;
  return param?.trim() || "";
}

/** Resolve id/slug/name → town UUID for `/online/search`. */
export function cityTownIdForApi(
  cities: City[],
  param?: string | null,
): string {
  const match = findCity(cities, param);
  if (match?.id) return match.id;
  return param?.trim() || "";
}
