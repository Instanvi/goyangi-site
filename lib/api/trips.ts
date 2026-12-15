/**
 * Compatibility re-exports — prefer feature services + hooks:
 * `@/features/trips/api/trips.service`, `@/features/bookings/api/bookings.service`,
 * `@/features/seats/api/seats.service`.
 */
export {
  fetchCities,
  getCities,
  getOperators,
  getPopularRoutes,
  getExploreDestinations,
  searchTrips,
  searchTripsWithConnections,
  searchOnlineSegments,
  getDatePrices,
  getTripById,
} from "@/features/trips/api/trips.service";

export { getTripSeats } from "@/features/seats/api/seats.service";

export {
  createOnlineBooking,
  lookupOnlineBooking,
  cancelOnlineBooking,
} from "@/features/bookings/api/bookings.service";
