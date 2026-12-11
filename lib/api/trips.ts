import { coreApi } from "@/lib/client-api";
import {
  CITIES,
  DEFAULT_ONLINE_TICKET_FEE_MINOR,
  OPERATORS,
  POPULAR_ROUTES,
  generateSeatMapResponse,
  generateTripsForRoute,
  getExploreFromCity,
  getInitialDemoBookings,
} from "@/lib/mocks/cameroon-data";
import type {
  ApiPaginatedResponse,
  CancelOnlineBookingInput,
  City,
  CreateOnlineBookingInput,
  CreateOnlineBookingResponse,
  DatePrice,
  ExploreDestination,
  OnlineBookingDetail,
  OnlinePayment,
  OnlineSeatMapResponse,
  OnlineTicket,
  OnlineTrip,
  Operator,
  PopularRoute,
  SearchOnlineTripsParams,
} from "@/lib/types";
import {
  addDaysISO,
  generateBookingReference,
  generateTicketQrCode,
  getTodayISO,
  normalizePhone,
  sleep,
  toISODateString,
} from "@/lib/utils";

// In-memory mock store for bookings created during the session
let sessionBookings: OnlineBookingDetail[] = getInitialDemoBookings();
const idempotencyCache = new Map<string, CreateOnlineBookingResponse>();

/**
 * Fetches canonical Cameroon towns from GET /api/v1/towns (UI_LOCATION_SEARCH_BOOKING.md §1),
 * falling back to the local CITIES directory if the core API is unreachable.
 */
export async function getCities(): Promise<City[]> {
  try {
    const res = await coreApi.get<{ data?: Array<Record<string, unknown>> }>("/towns");
    const rows = Array.isArray(res.data?.data) ? res.data.data : [];
    if (rows.length > 0) {
      return rows.map((row) => {
        const name = String(row.nameEn ?? row.name ?? row.nameFr ?? "");
        const id = String(row.id ?? name.toLowerCase().replace(/\s+/g, "-"));
        const region = String(row.region ?? row.regionName ?? "Cameroon");
        const fallback = CITIES.find(
          (c) => c.name.toLowerCase() === name.toLowerCase() || c.id === id
        );
        return {
          id,
          name,
          region,
          stations: fallback?.stations ?? [`Gare de ${name}`],
          popular: Boolean(row.tier && row.tier !== "basic") || fallback?.popular,
        };
      });
    }
  } catch {
    // Fallback to local mock directory when backend is offline
  }
  return CITIES;
}

export async function getOperators(): Promise<Operator[]> {
  return OPERATORS;
}

export async function getPopularRoutes(): Promise<PopularRoute[]> {
  return POPULAR_ROUTES;
}

export async function getExploreDestinations(
  fromCityId: string
): Promise<ExploreDestination[]> {
  return getExploreFromCity(fromCityId);
}

/**
 * Calls GET /api/v1/online/search?fromTownId=...&toTownId=...&date=YYYY-MM-DD
 * (UI_LOCATION_SEARCH_BOOKING.md §3.1) for segment-aware search, falling back
 * to GET /api/v1/online/trips and then local Cameroon mock trips when offline.
 */
export async function searchTrips(
  params: SearchOnlineTripsParams
): Promise<ApiPaginatedResponse<OnlineTrip>> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, Math.max(1, params.limit ?? 20));
  const dateISO = params.dateFrom ? toISODateString(params.dateFrom) : getTodayISO();

  if (
    params.originCity &&
    params.destinationCity &&
    params.originCity.toLowerCase() !== params.destinationCity.toLowerCase()
  ) {
    try {
      const segRes = await coreApi.get<{ data?: OnlineTrip[] }>("/online/search", {
        params: {
          fromTownId: params.originCity,
          toTownId: params.destinationCity,
          date: dateISO,
        },
      });
      const segData = Array.isArray(segRes.data?.data) ? segRes.data.data : [];
      if (segData.length > 0) {
        const total = segData.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const start = (page - 1) * limit;
        return {
          success: true,
          statusCode: 200,
          data: segData.slice(start, start + limit),
          meta: {
            page,
            limit,
            total,
            totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
          },
          timestamp: new Date().toISOString(),
          path: `/api/v1/online/search`,
        };
      }
    } catch {
      // Fall through to /online/trips or mock fallback
    }

    try {
      const liveRes = await coreApi.get<ApiPaginatedResponse<OnlineTrip>>(
        "/online/trips",
        {
          params: {
            originCity: params.originCity,
            destinationCity: params.destinationCity,
            dateFrom: `${dateISO}T00:00:00.000Z`,
            dateTo: `${dateISO}T23:59:59.999Z`,
            organizationId: params.organizationId,
            search: params.search,
            page,
            limit,
          },
        }
      );
      if (Array.isArray(liveRes.data?.data) && liveRes.data.data.length > 0) {
        return liveRes.data;
      }
    } catch {
      // Fallback to mock trips when backend is offline
    }
  }

  await sleep(160);
  let trips: OnlineTrip[] = [];
  if (
    params.originCity &&
    params.destinationCity &&
    params.originCity.toLowerCase() !== params.destinationCity.toLowerCase()
  ) {
    trips = generateTripsForRoute(params.originCity, params.destinationCity, dateISO);
  }

  if (params.organizationId) {
    trips = trips.filter((t) => t.organizationId === params.organizationId);
  }

  if (params.search) {
    const q = params.search.trim().toLowerCase();
    trips = trips.filter(
      (t) =>
        t.routeName.toLowerCase().includes(q) ||
        t.routeCode.toLowerCase().includes(q)
    );
  }

  const total = trips.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const data = trips.slice(start, start + limit);

  return {
    success: true,
    statusCode: 200,
    data,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    timestamp: new Date().toISOString(),
    path: `/api/v1/online/trips`,
  };
}

export async function getDatePrices(
  originCity: string,
  destinationCity: string,
  centerDate: string
): Promise<DatePrice[]> {
  const baseDate = centerDate || getTodayISO();
  const today = getTodayISO();
  const result: DatePrice[] = [];

  for (let offset = -2; offset <= 4; offset++) {
    const d = addDaysISO(baseDate, offset);
    if (d < today) continue;
    const trips = generateTripsForRoute(originCity, destinationCity, d);
    const lowestPriceMinor = trips.reduce(
      (min, t) => Math.min(min, t.priceMinor),
      trips[0]?.priceMinor ?? 5000
    );
    result.push({
      date: d,
      lowestPriceMinor,
      availableTrips: trips.length,
    });
  }

  return result;
}

export async function getTripById(tripId: string): Promise<OnlineTrip | null> {
  await sleep(90);
  const parts = tripId.split("_");
  if (parts.length >= 5 && parts[0] === "trip") {
    const [, from, to, date, idxStr] = parts;
    const trips = generateTripsForRoute(from, to, date);
    const idx = Number(idxStr);
    if (!Number.isNaN(idx) && trips[idx]) {
      return trips[idx];
    }
  }
  return generateTripsForRoute("douala", "yaounde", getTodayISO())[0] ?? null;
}

/**
 * Calls GET /api/v1/online/trips/:tripId/seats with mock fallback
 */
export async function getTripSeats(tripId: string): Promise<OnlineSeatMapResponse> {
  if (!tripId.startsWith("trip_")) {
    try {
      const res = await coreApi.get<{ data?: OnlineSeatMapResponse }>(
        `/online/trips/${tripId}/seats`
      );
      if (res.data?.data) return res.data.data;
    } catch {
      // Fallback to mock seat map
    }
  }
  await sleep(110);
  const trip = await getTripById(tripId);
  if (!trip) {
    throw new Error("Trip not found");
  }
  return generateSeatMapResponse(trip);
}

/**
 * Calls POST /api/v1/online/bookings (carrying boardingStopId & alightingStopId per passenger)
 * with graceful mock fallback when backend is offline.
 */
export async function createOnlineBooking(
  input: CreateOnlineBookingInput
): Promise<CreateOnlineBookingResponse> {
  if (!input.tripId.startsWith("trip_")) {
    try {
      const res = await coreApi.post<{ data?: CreateOnlineBookingResponse }>(
        "/online/bookings",
        input
      );
      if (res.data?.data) return res.data.data;
    } catch {
      // Fallback to local mock booking when backend is unreachable
    }
  }

  await sleep(500);

  if (input.idempotencyKey && idempotencyCache.has(input.idempotencyKey)) {
    return idempotencyCache.get(input.idempotencyKey)!;
  }

  const trip = await getTripById(input.tripId);
  if (!trip) {
    throw new Error("Trip not found");
  }

  const operator = OPERATORS.find((o) => o.id === trip.organizationId);
  const feePerPax = operator?.onlineTicketFeeMinor ?? DEFAULT_ONLINE_TICKET_FEE_MINOR;
  const paxCount = input.passengers.length;
  const subtotal = trip.priceMinor * paxCount;
  const serviceFeeMinor = feePerPax * paxCount;
  const totalMinor = subtotal + serviceFeeMinor;

  const now = new Date();
  const nowIso = now.toISOString();
  const holdMinutes = Math.min(30, Math.max(5, input.holdMinutes ?? 15));
  const expiresAt = new Date(now.getTime() + holdMinutes * 60 * 1000).toISOString();

  const bookingId = `bk_${Date.now().toString(36)}`;
  const customerId = `cust_${Date.now().toString(36)}`;
  const reference = generateBookingReference();

  const isAutoConfirmed = Boolean(input.payment?.autoConfirm);
  const bookingStatus = isAutoConfirmed ? "confirmed" : "pending";

  const tickets: OnlineTicket[] = input.passengers.map((pax, idx) => ({
    id: `tkt_${Date.now().toString(36)}_${idx}`,
    organizationId: trip.organizationId,
    bookingId,
    tripId: trip.id,
    passengerId: `pax_${Date.now().toString(36)}_${idx}`,
    seatNumber: pax.seatNumber.toUpperCase(),
    boardingStopId: pax.boardingStopId ?? null,
    alightingStopId: pax.alightingStopId ?? null,
    fareMinor: trip.priceMinor,
    luggageCount: pax.luggageCount ?? 0,
    qrCode: generateTicketQrCode(),
    status: "valid",
    checkedInAt: null,
    checkedInByMemberId: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    passengerName: `${pax.firstName} ${pax.lastName}`.trim(),
    passengerPhone: pax.phone ?? input.customer.phone ?? null,
    departureAt: trip.departureAt,
    routeName: trip.routeName,
    routeCode: trip.routeCode,
  }));

  const payments: OnlinePayment[] = [];
  let paymentSummary: CreateOnlineBookingResponse["payment"] = null;
  let instructions: string | null = null;

  if (input.payment) {
    const payId = `pay_${Date.now().toString(36)}`;
    const providerRef = `ext_${Math.random().toString(36).slice(2, 10)}`;
    const payerPhone = input.payment.phoneNumber ?? input.customer.phone ?? "";
    const paymentStatus = isAutoConfirmed ? "paid" : "pending";

    const paymentRecord: OnlinePayment = {
      id: payId,
      organizationId: trip.organizationId,
      bookingId,
      locationId: null,
      recordedByMemberId: null,
      method: input.payment.method,
      status: paymentStatus,
      amountMinor: totalMinor,
      currency: trip.currency,
      provider: input.payment.provider ?? null,
      providerReference: providerRef,
      idempotencyKey: input.idempotencyKey ? `pay:${input.idempotencyKey}` : null,
      failureReason: null,
      metadata: {},
      paidAt: isAutoConfirmed ? nowIso : null,
      refundedMinor: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    payments.push(paymentRecord);
    paymentSummary = {
      id: payId,
      status: paymentStatus,
      method: input.payment.method,
      amountMinor: totalMinor,
      currency: trip.currency,
      provider: input.payment.provider ?? null,
      providerReference: providerRef,
    };

    if (input.payment.method === "mobile_money") {
      instructions = `Approve the Mobile Money prompt on ${normalizePhone(payerPhone)}`;
    } else if (input.payment.method === "card") {
      instructions = "Card payment authorized.";
    }
  }

  const booking: OnlineBookingDetail = {
    id: bookingId,
    organizationId: trip.organizationId,
    reference,
    customerId,
    soldAtLocationId: null,
    soldByMemberId: null,
    channel: input.channel ?? "online",
    status: bookingStatus,
    totalMinor,
    serviceFeeMinor,
    discountMinor: 0,
    currency: trip.currency,
    expiresAt,
    idempotencyKey: input.idempotencyKey ?? null,
    cancelledAt: null,
    cancelReason: null,
    notes: input.notes ?? null,
    createdAt: nowIso,
    updatedAt: nowIso,
    customer: {
      id: customerId,
      organizationId: trip.organizationId,
      userId: null,
      firstName: input.customer.firstName,
      lastName: input.customer.lastName,
      email: input.customer.email ?? null,
      phone: input.customer.phone ? normalizePhone(input.customer.phone) : null,
      nationality: input.customer.nationality ?? "CM",
      preferredLanguage: input.customer.preferredLanguage ?? "en",
      isGuest: true,
      isBlocked: false,
    },
    tickets,
    payments,
  };

  sessionBookings = [booking, ...sessionBookings];

  const response: CreateOnlineBookingResponse = {
    booking,
    payment: paymentSummary,
    checkoutUrl: null,
    instructions,
  };

  if (input.idempotencyKey) {
    idempotencyCache.set(input.idempotencyKey, response);
  }

  return response;
}

function matchesContact(booking: OnlineBookingDetail, contact?: string): boolean {
  if (!contact || !contact.trim()) return true;
  const trimmed = contact.trim().toLowerCase();
  if (booking.customer.email && booking.customer.email.toLowerCase() === trimmed) {
    return true;
  }
  const inputDigits = trimmed.replace(/\D/g, "").slice(-9);
  const custDigits = (booking.customer.phone ?? "").replace(/\D/g, "").slice(-9);
  return Boolean(inputDigits && custDigits && inputDigits === custDigits);
}

/**
 * Calls GET /api/v1/online/bookings/:reference?contact=... with mock fallback
 */
export async function lookupOnlineBooking(
  reference: string,
  contact?: string
): Promise<OnlineBookingDetail | null> {
  try {
    const res = await coreApi.get<{ data?: OnlineBookingDetail }>(
      `/online/bookings/${encodeURIComponent(reference.trim())}`,
      { params: contact ? { contact } : undefined }
    );
    if (res.data?.data) return res.data.data;
  } catch {
    // Fallback to local mock store
  }

  await sleep(220);
  const normRef = reference.trim().toUpperCase();
  const found = sessionBookings.find(
    (b) => b.reference.toUpperCase() === normRef && matchesContact(b, contact)
  );
  return found ?? null;
}

/**
 * Calls POST /api/v1/online/bookings/:reference/cancel with mock fallback
 */
export async function cancelOnlineBooking(
  reference: string,
  input: CancelOnlineBookingInput
): Promise<OnlineBookingDetail | null> {
  try {
    const res = await coreApi.post<{ data?: OnlineBookingDetail }>(
      `/online/bookings/${encodeURIComponent(reference.trim())}/cancel`,
      input
    );
    if (res.data?.data) return res.data.data;
  } catch {
    // Fallback to local mock store
  }

  await sleep(280);
  const normRef = reference.trim().toUpperCase();
  const nowIso = new Date().toISOString();
  let updated: OnlineBookingDetail | null = null;

  sessionBookings = sessionBookings.map((b) => {
    if (b.reference.toUpperCase() === normRef && matchesContact(b, input.contact)) {
      updated = {
        ...b,
        status: "cancelled",
        cancelledAt: nowIso,
        cancelReason: input.reason?.trim() || "Cancelled online by passenger",
        updatedAt: nowIso,
        tickets: b.tickets.map((t) => ({
          ...t,
          status: "cancelled",
          updatedAt: nowIso,
        })),
      };
      return updated;
    }
    return b;
  });

  return updated;
}
