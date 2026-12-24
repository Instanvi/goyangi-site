export type {
  Amenity,
  ApiPaginatedResponse,
  ApiSuccessResponse,
  BusClass,
  City,
  DatePrice,
  ExploreDestination,
  OnlineTrip,
  Operator,
  PopularRoute,
  SearchOnlineTripsParams,
  TripStatus,
  TripStop,
} from "@/lib/types";

/** Station operating + POS connectivity (surfaced once core ships DTOs). */
export type StationOperatingStatus = "active" | "closed" | "inactive";
export type StationConnectivity = "online" | "offline" | "unknown";

export interface StationStatusBadge {
  operatingStatus?: StationOperatingStatus;
  connectivity?: StationConnectivity;
}

export interface ConnectionLeg {
  legSequence: 1 | 2;
  tripId: string;
  organizationId: string;
  operatorName: string;
  busClass?: string;
  origin: string;
  destination: string;
  departureAt: string;
  arrivalAt: string;
  startingPriceMinor: number;
  seatsAvailable: number;
  originLocationId?: string;
  originOperatingStatus?: StationOperatingStatus;
  originConnectivity?: StationConnectivity;
}

export interface TripConnection {
  connectionKey: string;
  totalDurationMinutes: number;
  layoverMinutes: number;
  transferHub: {
    locationId: string;
    name: string;
    city: string;
  };
  /** The second bus leaves from another station in the same town. */
  stationChange?: boolean;
  departureHub?: { locationId: string; name: string; city: string };
  totalFareMinor: number;
  serviceFeeMinor: number;
  grandTotalMinor: number;
  currency: string;
  crossOperator: boolean;
  priceBasis: string;
  legs: ConnectionLeg[];
}

export interface TripSearchResult {
  data: import("@/lib/types").OnlineTrip[];
  meta?: import("@/lib/types").PaginationMeta;
  hasDirectTrips: boolean;
  connections: TripConnection[];
}

export interface SearchTripsWithConnectionsParams {
  originCity?: string;
  destinationCity?: string;
  organizationId?: string;
  dateFrom?: string;
  dateTo?: string;
  includeConnections?: "auto" | "always" | "never";
  minLayoverMinutes?: number;
  maxLayoverMinutes?: number;
  page?: number;
  limit?: number;
}
