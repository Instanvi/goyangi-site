import { unstable_cache } from "next/cache";
import {
  getCities,
  getOperators,
  getPopularRoutes,
} from "@/lib/api/trips";
import type { City, Operator, PopularRoute } from "@/lib/types";

const TOWNS_REVALIDATE_SECONDS = 30 * 60;
const ORGS_REVALIDATE_SECONDS = 30 * 60;
const ROUTES_REVALIDATE_SECONDS = 10 * 60;

/** Long-lived SSR cache for Cameroon towns (`GET /towns`). */
export const getCachedCities: () => Promise<City[]> = unstable_cache(
  async () => getCities(),
  ["directory-cities"],
  { revalidate: TOWNS_REVALIDATE_SECONDS }
);

/**
 * Long-lived SSR cache for public operator catalog
 * (`GET /online/organizations`). Near-static — 30 minutes.
 */
export const getCachedOrganizations: () => Promise<Operator[]> = unstable_cache(
  async () => getOperators(),
  ["directory-organizations"],
  { revalidate: ORGS_REVALIDATE_SECONDS }
);

/** @deprecated Prefer getCachedOrganizations */
export const getCachedOperators = getCachedOrganizations;

/** Popular routes derived from upcoming trips — shorter TTL. */
export const getCachedPopularRoutes: () => Promise<PopularRoute[]> =
  unstable_cache(
    async () => getPopularRoutes(),
    ["directory-popular-routes"],
    { revalidate: ROUTES_REVALIDATE_SECONDS }
  );
