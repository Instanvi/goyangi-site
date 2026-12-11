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
  PopularRoute,
  SearchOnlineTripsParams,
} from "@/lib/types";
import { addDaysISO, getTodayISO, toISODateString } from "@/lib/utils";

/**
 * Fetches canonical Cameroon towns from GET /api/v1/towns
 * (UI_LOCATION_SEARCH_BOOKING.md §1). No mock fallback.
 */
export async function getCities(): Promise<City[]> {
  try {
    const res = await coreApi.get<{ data?: Array<Record<string, unknown>> }>(
      "/towns"
    );
    const rows = Array.isArray(res.data?.data) ? res.data.data : [];
    return rows.map((row) => {
      const name = String(row.nameEn ?? row.name ?? row.nameFr ?? "");
      const id = String(row.id ?? name.toLowerCase().replace(/\s+/g, "-"));
      const region = String(row.region ?? row.regionName ?? "Cameroon");
      return {
        id,
        name,
        region,
        stations: [`${name} Terminal`],
        popular: Boolean(row.tier && row.tier !== "basic"),
      };
    });
  } catch {
    return [];
  }
}

/**
 * Derives active operators from upcoming live trips (GET /api/v1/online/trips).
 */
export async function getOperators(): Promise<Operator[]> {
  try {
    const res = await coreApi.get<ApiPaginatedResponse<OnlineTrip>>(
      "/online/trips",
      { params: { page: 1, limit: 100 } }
    );
    const trips = Array.isArray(res.data?.data) ? res.data.data : [];
    const byOrg = new Map<string, Operator>();
    trips.forEach((trip) => {
      if (!byOrg.has(trip.organizationId)) {
        const shortName = trip.organizationName
          .split(" ")
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase();
        byOrg.set(trip.organizationId, {
          id: trip.organizationId,
          slug: trip.organizationSlug,
          name: trip.organizationName,
          shortName,
          rating: trip.organizationRating ?? 4.7,
          reviewCount: trip.organizationReviewCount ?? 0,
          accentColor: trip.organizationAccentColor ?? "#3563FF",
          busClasses: [trip.busClass],
          description: `${trip.organizationName} intercity bus service`,
        });
      }
    });
    return Array.from(byOrg.values());
  } catch {
    return [];
  }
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

/**
 * Derives popular routes from upcoming live trips (GET /api/v1/online/trips).
 */
export async function getPopularRoutes(): Promise<PopularRoute[]> {
  try {
    const res = await coreApi.get<ApiPaginatedResponse<OnlineTrip>>(
      "/online/trips",
      { params: { page: 1, limit: 100 } }
    );
    const trips = Array.isArray(res.data?.data) ? res.data.data : [];
    const byRoute = new Map<string, PopularRoute>();
    trips.forEach((trip) => {
      const key = `${trip.originCity.toLowerCase()}-${trip.destinationCity.toLowerCase()}`;
      const existing = byRoute.get(key);
      if (!existing) {
        byRoute.set(key, {
          id: key,
          fromCityId: trip.originCity.toLowerCase(),
          fromCityName: trip.originCity,
          toCityId: trip.destinationCity.toLowerCase(),
          toCityName: trip.destinationCity,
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
  } catch {
    return [];
  }
}

/**
 * Derives cheapest destinations from a chosen origin city using live trips.
 */
export async function getExploreDestinations(
  fromCityId: string
): Promise<ExploreDestination[]> {
  try {
    const res = await coreApi.get<ApiPaginatedResponse<OnlineTrip>>(
      "/online/trips",
      {
        params: {
          originCity: fromCityId,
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
      const key = trip.destinationCity.toLowerCase();
      const existing = byDest.get(key);
      if (!existing) {
        byDest.set(key, {
          cityId: key,
          cityName: trip.destinationCity,
          region: "Cameroon",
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
 * No mock fallback — returns real backend results or throws real errors.
 */
export async function searchTrips(
  params: SearchOnlineTripsParams
): Promise<ApiPaginatedResponse<OnlineTrip>> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, Math.max(1, params.limit ?? 20));
  const dateISO = params.dateFrom
    ? toISODateString(params.dateFrom)
    : getTodayISO();

  const res = await coreApi.get<ApiPaginatedResponse<OnlineTrip>>(
    "/online/trips",
    {
      params: {
        originCity: params.originCity || undefined,
        destinationCity: params.destinationCity || undefined,
        organizationId: params.organizationId || undefined,
        dateFrom: params.dateFrom || `${dateISO}T00:00:00.000Z`,
        dateTo: params.dateTo || `${dateISO}T23:59:59.999Z`,
        search: params.search || undefined,
        page,
        limit,
      },
    }
  );
  return res.data;
}

/**
 * Queries a 7-day window from GET /api/v1/online/trips and computes lowest
 * priceMinor per date from live backend departures.
 */
export async function getDatePrices(
  originCity: string,
  destinationCity: string,
  centerDate: string
): Promise<DatePrice[]> {
  const baseDate = centerDate || getTodayISO();
  const today = getTodayISO();
  const startCandidate = addDaysISO(baseDate, -2);
  const startDate = startCandidate < today ? today : startCandidate;
  const endDate = addDaysISO(baseDate, 4);

  try {
    const res = await coreApi.get<ApiPaginatedResponse<OnlineTrip>>(
      "/online/trips",
      {
        params: {
          originCity: originCity || undefined,
          destinationCity: destinationCity || undefined,
          dateFrom: `${startDate}T00:00:00.000Z`,
          dateTo: `${endDate}T23:59:59.999Z`,
          page: 1,
          limit: 100,
        },
      }
    );
    const trips = Array.isArray(res.data?.data) ? res.data.data : [];
    const byDate = new Map<string, { lowest: number; count: number }>();

    trips.forEach((trip) => {
      const d = toISODateString(trip.departureAt);
      const cur = byDate.get(d);
      if (!cur) {
        byDate.set(d, { lowest: trip.priceMinor, count: 1 });
      } else {
        cur.lowest = Math.min(cur.lowest, trip.priceMinor);
        cur.count += 1;
      }
    });

    const result: DatePrice[] = [];
    for (let offset = -2; offset <= 4; offset++) {
      const d = addDaysISO(baseDate, offset);
      if (d < today) continue;
      const entry = byDate.get(d);
      if (entry) {
        result.push({
          date: d,
          lowestPriceMinor: entry.lowest,
          availableTrips: entry.count,
        });
      }
    }
    return result;
  } catch {
    return [];
  }
}

/**
 * Fetches a single trip by ID from live upcoming trips.
 */
export async function getTripById(tripId: string): Promise<OnlineTrip | null> {
  try {
    const res = await coreApi.get<ApiPaginatedResponse<OnlineTrip>>(
      "/online/trips",
      { params: { page: 1, limit: 100 } }
    );
    const trips = Array.isArray(res.data?.data) ? res.data.data : [];
    return trips.find((t) => t.id === tripId) ?? null;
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
