import {
  CITIES,
  OPERATORS,
  POPULAR_ROUTES,
  generateSeatMap,
  generateTripsForRoute,
  getExploreFromCity,
  getInitialDemoBookings,
} from "@/lib/mocks/cameroon-data";
import type {
  Booking,
  City,
  DatePrice,
  ExploreDestination,
  Operator,
  Passenger,
  PaymentMethod,
  PopularRoute,
  SearchTripParams,
  Seat,
  Trip,
} from "@/lib/types";
import { addDaysISO, generateBookingCode, getTodayISO, sleep } from "@/lib/utils";

// In-memory mock store for bookings created during the session
let sessionBookings: Booking[] = getInitialDemoBookings();

export async function getCities(): Promise<City[]> {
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

export async function searchTrips(params: SearchTripParams): Promise<Trip[]> {
  // Subtle realistic latency so skeleton states are visible but snappy
  await sleep(180);
  if (!params.from || !params.to || params.from === params.to) {
    return [];
  }
  const date = params.date || getTodayISO();
  return generateTripsForRoute(params.from, params.to, date);
}

export async function getDatePrices(
  fromCityId: string,
  toCityId: string,
  centerDate: string
): Promise<DatePrice[]> {
  const baseDate = centerDate || getTodayISO();
  const today = getTodayISO();
  const result: DatePrice[] = [];

  for (let offset = -2; offset <= 4; offset++) {
    const d = addDaysISO(baseDate, offset);
    if (d < today) continue;
    const trips = generateTripsForRoute(fromCityId, toCityId, d);
    const lowestPriceXAF = trips.reduce(
      (min, t) => Math.min(min, t.priceXAF),
      trips[0]?.priceXAF ?? 5000
    );
    result.push({
      date: d,
      lowestPriceXAF,
      availableTrips: trips.length,
    });
  }

  return result;
}

export async function getTripById(tripId: string): Promise<Trip | null> {
  await sleep(100);
  // Parse deterministic ID: trip_{from}_{to}_{date}_{idx}
  const parts = tripId.split("_");
  if (parts.length >= 5 && parts[0] === "trip") {
    const [, from, to, date, idxStr] = parts;
    const trips = generateTripsForRoute(from, to, date);
    const idx = Number(idxStr);
    if (!Number.isNaN(idx) && trips[idx]) {
      return trips[idx];
    }
  }
  // Fallback to default Douala -> Yaounde trip
  return generateTripsForRoute("douala", "yaounde", getTodayISO())[0] ?? null;
}

export async function getTripSeats(trip: Trip): Promise<Seat[]> {
  await sleep(120);
  return generateSeatMap(trip);
}

export async function createBooking(input: {
  trip: Trip;
  seats: string[];
  passenger: Passenger;
  paymentMethod: PaymentMethod;
}): Promise<Booking> {
  await sleep(650);
  const booking: Booking = {
    code: generateBookingCode(),
    trip: input.trip,
    seats: input.seats,
    passenger: input.passenger,
    paymentMethod: input.paymentMethod,
    totalPaidXAF: input.trip.priceXAF * input.seats.length,
    status: "confirmed",
    createdAt: new Date().toISOString(),
  };
  sessionBookings = [booking, ...sessionBookings];
  return booking;
}

export async function lookupBooking(
  code: string,
  phone: string
): Promise<Booking | null> {
  await sleep(250);
  const normCode = code.trim().toUpperCase();
  const normPhone = phone.replace(/\D/g, "").slice(-9);
  const found = sessionBookings.find((b) => {
    const bPhone = b.passenger.phone.replace(/\D/g, "").slice(-9);
    return b.code.toUpperCase() === normCode && (!normPhone || bPhone === normPhone);
  });
  return found ?? null;
}

export async function cancelBooking(code: string): Promise<Booking | null> {
  await sleep(300);
  let updated: Booking | null = null;
  sessionBookings = sessionBookings.map((b) => {
    if (b.code.toUpperCase() === code.trim().toUpperCase()) {
      updated = { ...b, status: "cancelled" };
      return updated;
    }
    return b;
  });
  return updated;
}

export async function rescheduleBooking(
  code: string,
  newDate: string
): Promise<Booking | null> {
  await sleep(300);
  let updated: Booking | null = null;
  sessionBookings = sessionBookings.map((b) => {
    if (b.code.toUpperCase() === code.trim().toUpperCase()) {
      updated = {
        ...b,
        trip: { ...b.trip, date: newDate },
      };
      return updated;
    }
    return b;
  });
  return updated;
}
