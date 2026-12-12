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
 * Resolve a URL/search param that may be a town id, slug, or display name
 * against the live `/towns` directory.
 */
export function findCity(cities: City[], param?: string | null): City | undefined {
  if (!param || cities.length === 0) return undefined;
  const norm = normalizeCityQuery(param);
  return cities.find((city) => {
    const id = normalizeCityQuery(city.id);
    const name = normalizeCityQuery(city.name);
    const slug = normalizeCityQuery(city.name.replace(/\s+/g, "-"));
    return id === norm || name === norm || slug === norm || name.includes(norm);
  });
}

/** Prefer the canonical town id for URL params. */
export function cityIdForUrl(cities: City[], param?: string | null): string {
  return findCity(cities, param)?.id ?? (param?.trim() || "");
}

/** Resolve id/name/slug → city display name for `/online/trips` filters. */
export function cityNameForApi(cities: City[], param?: string | null): string {
  const match = findCity(cities, param);
  if (match) return match.name;
  return param?.trim() || "";
}
