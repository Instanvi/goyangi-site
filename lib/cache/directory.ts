import { unstable_cache } from "next/cache";
import { listAmenities } from "@/features/amenities/api/amenities.service";
import {
  getCities,
  getExploreDestinations,
  getOperators,
  getPopularRoutes,
} from "@/features/trips/api/trips.service";
import { reviewsService } from "@/features/reviews/reviews.service";
import type {
  AmenityCatalogItem,
  City,
  ExploreDestination,
  Operator,
  PopularRoute,
} from "@/lib/types";

const TOWNS_REVALIDATE_SECONDS = 30 * 60;
const ORGS_REVALIDATE_SECONDS = 30 * 60;
const AMENITIES_REVALIDATE_SECONDS = 30 * 60;
const ROUTES_REVALIDATE_SECONDS = 10 * 60;

/**
 * Long-lived SSR cache for Cameroon towns (`GET /towns`).
 * Empty results are not cached so a cold/missed Core does not poison the catalog.
 */
export const getCachedCities: () => Promise<City[]> = unstable_cache(
  async () => {
    const cities = await getCities();
    if (cities.length === 0) {
      throw new Error("Town directory unavailable");
    }
    return cities;
  },
  ["directory-cities"],
  { revalidate: TOWNS_REVALIDATE_SECONDS }
);

/**
 * Long-lived SSR cache for public operator catalog
 * (`GET /online/organizations`). Near-static — 30 minutes.
 * Empty results are not cached so a cold Core does not poison the catalog.
 */
export const getCachedOrganizations: () => Promise<Operator[]> = unstable_cache(
  async () => {
    const operators = await getOperators();
    if (operators.length === 0) {
      throw new Error("Operator directory unavailable");
    }
    return operators;
  },
  ["directory-organizations"],
  { revalidate: ORGS_REVALIDATE_SECONDS }
);

/** @deprecated Prefer getCachedOrganizations */
export const getCachedOperators = getCachedOrganizations;

/**
 * Platform amenity catalog (`GET /online/amenities`).
 * Empty results are not cached.
 */
export const getCachedAmenities: () => Promise<AmenityCatalogItem[]> =
  unstable_cache(
    async () => {
      const amenities = await listAmenities();
      if (amenities.length === 0) {
        throw new Error("Amenity directory unavailable");
      }
      return amenities;
    },
    ["directory-amenities"],
    { revalidate: AMENITIES_REVALIDATE_SECONDS }
  );

/** Newest passenger reviews for the home page. */
export const getCachedRecentReviews = unstable_cache(
  () => reviewsService.recent(6),
  ["directory-recent-reviews"],
  { revalidate: ROUTES_REVALIDATE_SECONDS }
);

/** Popular routes derived from upcoming trips — shorter TTL. */
export const getCachedPopularRoutes: () => Promise<PopularRoute[]> =
  unstable_cache(
    async () => getPopularRoutes(),
    ["directory-popular-routes"],
    { revalidate: ROUTES_REVALIDATE_SECONDS }
  );

/** Explore destinations from a given origin — 10 minute TTL, keyed by fromCityId. */
export function getCachedExploreDestinations(
  fromCityId: string
): Promise<ExploreDestination[]> {
  return unstable_cache(
    async () => getExploreDestinations(fromCityId),
    ["directory-explore-destinations", fromCityId],
    { revalidate: ROUTES_REVALIDATE_SECONDS }
  )();
}
