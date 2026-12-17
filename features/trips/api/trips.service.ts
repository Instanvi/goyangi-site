import { cache } from "react";
import { listOrganizations } from "@/features/organizations/api/organizations.service";
import { cityNameForApi, cityTownIdForApi, findCity } from "@/lib/cities";
import { coreApi, extractApiErrorMessage } from "@/lib/client-api";
import type {
  ApiPaginatedResponse,
  ApiSuccessResponse,
  CancelOnlineBookingInput,
  City,
  CreateOnlineBookingInput,
  CreateOnlineBookingResponse,
  DatePrice,
  ExploreDestination,
  OnlineBookingDetail,
  OnlineSeatMapResponse,
  OnlineTrip,
  Operator,
  Amenity,
  BusClass,
  TripStatus,
  TripStop,
  PopularRoute,
  SearchOnlineTripsParams,
} from "@/lib/types";
import {
  addDaysISO,
  bookableDayWindow,
  getTodayISO,
  hasDeparted,
  toISODateString,
} from "@/lib/utils";

/**
 * Live town directory via axios `coreApi` (`GET /api/v1/towns`).
 * Use this from TanStack Query on the client — never wrap in React `cache()`.
 */
export async function fetchCities(): Promise<City[]> {
  try {
    const res = await coreApi.get<{
      data?: Array<Record<string, unknown>> | { data?: unknown };
    }>("/towns");
    const payload = res.data?.data;
    const rows = Array.isArray(payload)
      ? payload
      : Array.isArray(res.data)
        ? (res.data as unknown as Array<Record<string, unknown>>)
        : [];
    const cities: City[] = [];
    for (const row of rows) {
      const name = String(row.nameEn ?? row.name ?? row.nameFr ?? "").trim();
      if (!name) continue;
      const townId = String(row.id ?? "").trim();
      const slug =
        String(row.slug ?? "")
          .trim()
          .toLowerCase() ||
        name
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/\s+/g, "-");
      // Prefer seeded town UUID for /online/search; fall back to slug only if missing.
      const id = townId || slug;
      const region = String(
        row.regionEn ??
          row.regionFr ??
          row.region ??
          row.regionName ??
          "Cameroon"
      );
      const tier = String(row.tier ?? "");
      cities.push({
        id,
        slug,
        name,
        region,
        stations: [`${name} Terminal`],
        popular:
          tier === "major_hub" ||
          tier === "regional_capital" ||
          Boolean(row.popular),
      });
    }
    return cities;
  } catch {
    return [];
  }
}

/**
 * SSR / RSC helper: same as `fetchCities`, deduped per React request via `cache()`.
 * Client hooks must call `fetchCities` so empty failures are not memoized forever.
 */
export const getCities = cache(fetchCities);

async function resolveTripCities(
  originCity?: string,
  destinationCity?: string
): Promise<{ originCity?: string; destinationCity?: string }> {
  if (!originCity && !destinationCity) {
    return { originCity, destinationCity };
  }
  const cities = await getCities();
  return {
    originCity: originCity ? cityNameForApi(cities, originCity) : undefined,
    destinationCity: destinationCity
      ? cityNameForApi(cities, destinationCity)
      : undefined,
  };
}

/** Shared upcoming-trips page used by operators + popular routes. */
async function fetchUpcomingTrips(
  limit = 100
): Promise<OnlineTrip[]> {
  const res = await coreApi.get<ApiPaginatedResponse<OnlineTrip>>(
    "/online/trips",
    { params: { page: 1, limit } }
  );
  const trips = Array.isArray(res.data?.data) ? res.data.data : [];
  return trips.filter((trip) => !hasDeparted(trip.departureAt));
}

function computeDurationMin(trip: OnlineTrip): number {
  if (trip.estimatedDurationMin && trip.estimatedDurationMin > 0) {
    return trip.estimatedDurationMin;
  }
  const start = new Date(trip.departureAt).getTime();
  const end = new Date(trip.estimatedArrivalAt).getTime();
  if (!Number.isNaN(start) && !Number.isNaN(end) && end > start) {
    return Math.round((end - start) / 60000);
  }
  return 0;
}

function derivePopularRoutes(
  trips: OnlineTrip[],
  cities: City[]
): PopularRoute[] {
  const byRoute = new Map<string, PopularRoute>();
  trips.forEach((trip) => {
    const fromCity = findCity(cities, trip.originCity);
    const toCity = findCity(cities, trip.destinationCity);
    // Popular-route links use slugs in the URL (`?from=douala`).
    const fromCityId =
      fromCity?.slug ??
      trip.originCity
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "-");
    const toCityId =
      toCity?.slug ??
      trip.destinationCity
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "-");
    const key = `${fromCityId}-${toCityId}`;
    const existing = byRoute.get(key);
    if (!existing) {
      byRoute.set(key, {
        id: key,
        fromCityId,
        fromCityName: fromCity?.name ?? trip.originCity,
        toCityId,
        toCityName: toCity?.name ?? trip.destinationCity,
        fromPriceMinor: trip.priceMinor,
        durationMinutes: computeDurationMin(trip),
        dailyDepartures: 1,
      });
    } else {
      existing.fromPriceMinor = Math.min(
        existing.fromPriceMinor,
        trip.priceMinor
      );
      existing.dailyDepartures += 1;
    }
  });
  return Array.from(byRoute.values()).slice(0, 6);
}

/**
 * Public operator catalog: GET /api/v1/online/organizations
 * Returns only orgs that allow online reservations.
 * Prefer `listOrganizations` + `useOrganizations` on the client.
 */
export async function getOperators(): Promise<Operator[]> {
  return listOrganizations({ page: 1, limit: 100 });
}

/**
 * Derives popular routes from upcoming live trips (GET /api/v1/online/trips).
 * `fromCityId` / `toCityId` are town ids when the towns directory can resolve them.
 */
export async function getPopularRoutes(): Promise<PopularRoute[]> {
  try {
    const [trips, cities] = await Promise.all([
      fetchUpcomingTrips(100),
      getCities(),
    ]);
    return derivePopularRoutes(trips, cities);
  } catch {
    return [];
  }
}

/**
 * Derives cheapest destinations from a chosen origin city using live trips.
 * `fromCityId` may be a town id, slug, or name — resolved before the API call.
 */
export async function getExploreDestinations(
  fromCityId: string
): Promise<ExploreDestination[]> {
  try {
    const cities = await getCities();
    const originName = cityNameForApi(cities, fromCityId) || fromCityId;
    const res = await coreApi.get<ApiPaginatedResponse<OnlineTrip>>(
      "/online/trips",
      {
        params: {
          originCity: originName,
          page: 1,
          limit: 100,
        },
      }
    );
    const trips = Array.isArray(res.data?.data) ? res.data.data : [];
    const byDest = new Map<
      string,
      ExploreDestination & { orgIds: Set<string> }
    >();
    trips.forEach((trip) => {
      const destCity = findCity(cities, trip.destinationCity);
      // Explore links use slugs in the URL when present.
      const key =
        destCity?.slug ??
        destCity?.id ??
        trip.destinationCity.toLowerCase().replace(/\s+/g, "-");
      const existing = byDest.get(key);
      if (!existing) {
        byDest.set(key, {
          cityId: key,
          cityName: destCity?.name ?? trip.destinationCity,
          region: destCity?.region ?? "Cameroon",
          lowestPriceMinor: trip.priceMinor,
          durationMinutes: trip.estimatedDurationMin,
          operatorsCount: 1,
          orgIds: new Set([trip.organizationId]),
        });
      } else {
        existing.lowestPriceMinor = Math.min(
          existing.lowestPriceMinor,
          trip.priceMinor
        );
        existing.orgIds.add(trip.organizationId);
        existing.operatorsCount = existing.orgIds.size;
      }
    });
    return Array.from(byDest.values()).map(({ orgIds: _, ...rest }) => rest);
  } catch {
    return [];
  }
}

/**
 * Live trip search via GET /api/v1/online/trips (ONLINE_BOOKING_API.md §1).
 * Resolves town ids in origin/destination to city names for the API.
 */
export async function searchTrips(
  params: SearchOnlineTripsParams
): Promise<ApiPaginatedResponse<OnlineTrip>> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, Math.max(1, params.limit ?? 20));
  const dateISO = params.dateFrom
    ? toISODateString(params.dateFrom)
    : getTodayISO();
  const window = bookableDayWindow(dateISO);

  const { originCity, destinationCity } = await resolveTripCities(
    params.originCity,
    params.destinationCity
  );

  const res = await coreApi.get<ApiPaginatedResponse<OnlineTrip>>(
    "/online/trips",
    {
      params: {
        originCity: originCity || undefined,
        destinationCity: destinationCity || undefined,
        organizationId: params.organizationId || undefined,
        dateFrom: window.dateFrom,
        dateTo: window.dateTo,
        search: params.search || undefined,
        page,
        limit,
      },
    }
  );
  const trips = (Array.isArray(res.data?.data) ? res.data.data : []).filter(
    (trip) => !hasDeparted(trip.departureAt)
  );
  return { ...res.data, data: trips };
}

/**
 * Direct trips + 1-stop connections (client-app-interconnection-api.md §3.1).
 * `includeConnections` defaults to `auto` (connections when no directs).
 */
export async function searchTripsWithConnections(params: {
  originCity?: string;
  destinationCity?: string;
  organizationId?: string;
  dateFrom?: string;
  includeConnections?: "auto" | "always" | "never";
  minLayoverMinutes?: number;
  maxLayoverMinutes?: number;
  page?: number;
  limit?: number;
}): Promise<{
  data: OnlineTrip[];
  meta?: ApiPaginatedResponse<OnlineTrip>["meta"];
  hasDirectTrips: boolean;
  connections: import("../types").TripConnection[];
}> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, Math.max(1, params.limit ?? 20));
  const dateISO = params.dateFrom
    ? toISODateString(params.dateFrom)
    : getTodayISO();
  const window = bookableDayWindow(dateISO);
  const { originCity, destinationCity } = await resolveTripCities(
    params.originCity,
    params.destinationCity
  );

  const res = await coreApi.get<
    ApiPaginatedResponse<OnlineTrip> & {
      hasDirectTrips?: boolean;
      connections?: import("../types").TripConnection[];
    }
  >("/online/trips", {
    params: {
      originCity: originCity || undefined,
      destinationCity: destinationCity || undefined,
      organizationId: params.organizationId || undefined,
      dateFrom: window.dateFrom,
      dateTo: window.dateTo,
      includeConnections: params.includeConnections ?? "auto",
      minLayoverMinutes: params.minLayoverMinutes,
      maxLayoverMinutes: params.maxLayoverMinutes,
      page,
      limit,
    },
  });

  const trips = (Array.isArray(res.data?.data) ? res.data.data : []).filter(
    (trip) => !hasDeparted(trip.departureAt)
  );
  const connections = Array.isArray(res.data.connections)
    ? res.data.connections
    : [];

  return {
    data: trips,
    meta: res.data.meta,
    hasDirectTrips: Boolean(res.data.hasDirectTrips ?? trips.length > 0),
    connections,
  };
}

interface OnlineSearchStop {
  stopId?: string;
  name?: string;
  city?: string;
  sequence?: number;
}

interface OnlineSearchItem {
  tripId: string;
  routeId?: string;
  routeCode?: string;
  routeName?: string;
  organizationId?: string;
  organizationName?: string;
  organizationSlug?: string;
  boarding?: OnlineSearchStop;
  alighting?: OnlineSearchStop;
  departureAt: string;
  arrivalAt: string;
  durationMin?: number;
  intermediateStopsCount?: number;
  segmentFareMinor?: number;
  currency?: string;
  seatsTotal?: number;
  seatsAvailable?: number;
  status?: string;
  busClass?: string;
  amenities?: string[];
  originLocationId?: string;
  originOperatingStatus?: "active" | "closed" | "inactive";
  originConnectivity?: "online" | "offline" | "unknown";
}

function mapSearchStop(
  stop: OnlineSearchStop | undefined,
  time: string,
  type: TripStop["type"]
): TripStop | null {
  if (!stop?.stopId || !stop.name) return null;
  return {
    id: stop.stopId,
    station: stop.name,
    time,
    type,
  };
}

function mapSearchItem(item: OnlineSearchItem): OnlineTrip | null {
  const boarding = mapSearchStop(item.boarding, item.departureAt, "boarding");
  const alighting = mapSearchStop(item.alighting, item.arrivalAt, "dropoff");
  if (!item.tripId || !boarding || !alighting) return null;
  if (hasDeparted(item.departureAt)) return null;

  const busClass: BusClass =
    String(item.busClass ?? "standard")
      .trim()
      .toLowerCase() || "standard";
  const status: TripStatus =
    item.status === "boarding" ? "boarding" : "scheduled";
  const amenities = (item.amenities ?? [])
    .map((a) => String(a).trim().toLowerCase())
    .filter(Boolean) as Amenity[];

  return {
    id: item.tripId,
    organizationId: item.organizationId ?? "",
    organizationName: item.organizationName ?? "",
    organizationSlug: item.organizationSlug ?? "",
    routeId: item.routeId ?? "",
    routeName: item.routeName ?? "",
    routeCode: item.routeCode ?? "",
    originName: boarding.station,
    originCity: item.boarding?.city || boarding.station,
    destinationName: alighting.station,
    destinationCity: item.alighting?.city || alighting.station,
    departureAt: item.departureAt,
    estimatedArrivalAt: item.arrivalAt,
    estimatedDurationMin: item.durationMin ?? 0,
    priceMinor: item.segmentFareMinor ?? 0,
    currency: item.currency || "XAF",
    seatsTotal: item.seatsTotal ?? 0,
    seatsAvailable: item.seatsAvailable ?? 0,
    status,
    busClass,
    amenities,
    stops: [boarding, alighting],
    intermediateStopsCount: item.intermediateStopsCount ?? 0,
    originLocationId: item.originLocationId,
    originOperatingStatus: item.originOperatingStatus,
    originConnectivity: item.originConnectivity,
  };
}

/**
 * Passenger segment search: GET /api/v1/online/search.
 * Accepts town UUID, slug, or name; resolves to seeded town UUID before the call.
 * Pass `townIdsResolved: true` when fromTownId/toTownId are already town UUIDs
 * (e.g. getDatePrices) to skip the per-call cities fetch.
 * Each result is the boarding and drop-off for the chosen towns, with real stop ids.
 */
export async function searchOnlineSegments(params: {
  fromTownId: string;
  toTownId: string;
  date: string;
  /** Skip fetchCities; treat fromTownId/toTownId as resolved town UUIDs. */
  townIdsResolved?: boolean;
}): Promise<OnlineTrip[]> {
  let fromTownId = params.fromTownId.trim();
  let toTownId = params.toTownId.trim();
  if (!params.townIdsResolved) {
    const cities = await fetchCities();
    fromTownId = cityTownIdForApi(cities, params.fromTownId);
    toTownId = cityTownIdForApi(cities, params.toTownId);
  }
  const date = toISODateString(params.date);
  if (!fromTownId || !toTownId || fromTownId === toTownId) return [];

  const res = await coreApi.get<{
    data?: { items?: OnlineSearchItem[] };
  }>("/online/search", {
    params: { fromTownId, toTownId, date },
    timeout: 30000,
  });
  const items = Array.isArray(res.data?.data?.items) ? res.data.data.items : [];
  return items
    .map(mapSearchItem)
    .filter((trip): trip is OnlineTrip => trip !== null);
}

/**
 * Lowest priceMinor per date for today through the next 13 days.
 * Uses the same segment search as result cards (`/online/search` + town UUIDs)
 * so the date strip matches fares passengers actually see.
 */
export async function getDatePrices(
  originCity: string,
  destinationCity: string
): Promise<DatePrice[]> {
  const today = getTodayISO();
  const cities = await fetchCities();
  const fromTownId = cityTownIdForApi(cities, originCity);
  const toTownId = cityTownIdForApi(cities, destinationCity);
  if (!fromTownId || !toTownId || fromTownId === toTownId) return [];

  const settled = await Promise.allSettled(
    Array.from({ length: 14 }, (_, offset) => {
      const date = addDaysISO(today, offset);
      return searchOnlineSegments({
        fromTownId,
        toTownId,
        date,
        townIdsResolved: true,
      }).then((trips) => ({ date, trips }));
    })
  );

  const result: DatePrice[] = [];
  for (const entry of settled) {
    if (entry.status !== "fulfilled") continue;
    const { date, trips } = entry.value;
    if (trips.length === 0) continue;
    let lowest = trips[0]!.priceMinor;
    for (const trip of trips) {
      lowest = Math.min(lowest, trip.priceMinor);
    }
    result.push({
      date,
      lowestPriceMinor: lowest,
      availableTrips: trips.length,
    });
  }
  return result;
}

/**
 * Fetches a single trip by ID: GET /api/v1/online/trips/:tripId.
 */
export async function getTripById(tripId: string): Promise<OnlineTrip | null> {
  try {
    const res = await coreApi.get<ApiSuccessResponse<OnlineTrip>>(
      `/online/trips/${encodeURIComponent(tripId)}`
    );
    const trip = res.data?.data;
    if (!trip?.id) return null;
    return trip;
  } catch {
    return null;
  }
}

/**
 * Live real-time seat map: GET /api/v1/online/trips/:tripId/seats
 * (ONLINE_BOOKING_API.md §2). No mock fallback.
 */
export async function getTripSeats(
  tripId: string
): Promise<OnlineSeatMapResponse> {
  try {
    const res = await coreApi.get<ApiSuccessResponse<OnlineSeatMapResponse>>(
      `/online/trips/${encodeURIComponent(tripId)}/seats`
    );
    return res.data.data;
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not load seat map for this trip.")
    );
  }
}

/**
 * Live one-shot booking creation: POST /api/v1/online/bookings
 * (ONLINE_BOOKING_API.md §3). No mock fallback.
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
 * Live booking lookup: GET /api/v1/online/bookings/:reference?contact=...
 * (ONLINE_BOOKING_API.md §4). No mock fallback.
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
      extractApiErrorMessage(error, "Booking not found or contact does not match.")
    );
  }
}

/**
 * Live booking cancellation: POST /api/v1/online/bookings/:reference/cancel
 * (ONLINE_BOOKING_API.md §5). No mock fallback.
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
