export type BusClass = "VIP" | "Standard";

export type Amenity = "ac" | "wifi" | "usb" | "toilet" | "snacks" | "reclining";

export type SeatStatus = "available" | "selected" | "taken" | "reserved";

export type PaymentMethod = "mtn_momo" | "orange_money" | "card";

export type SortOption = "best" | "cheapest" | "fastest" | "earliest";

export type DeparturePeriod = "morning" | "afternoon" | "evening";

export interface City {
  id: string;
  name: string;
  region: string;
  stations: string[];
  popular?: boolean;
}

export interface Operator {
  id: string;
  name: string;
  shortName: string;
  rating: number;
  reviewCount: number;
  accentColor: string;
  verified: boolean;
  fleetSize: number;
}

export interface TripStop {
  station: string;
  time: string;
  type: "boarding" | "stop" | "dropoff";
}

export interface Trip {
  id: string;
  operatorId: string;
  operator: Operator;
  fromCityId: string;
  fromCityName: string;
  toCityId: string;
  toCityName: string;
  boardingPoint: string;
  dropoffPoint: string;
  date: string; // YYYY-MM-DD
  departureTime: string; // HH:mm
  arrivalTime: string; // HH:mm
  durationMinutes: number;
  busClass: BusClass;
  priceXAF: number;
  seatsLeft: number;
  totalSeats: number;
  amenities: Amenity[];
  stops: TripStop[];
  luggagePolicy: string;
  cancellationPolicy: string;
  busModel: string;
  layoutType: "2x2" | "2x3";
}

export interface Seat {
  id: string;
  number: string;
  row: number;
  col: number; // 0,1 = left; 2 = aisle; 3,4 = right (or 3,4,5 for 2x3)
  status: Exclude<SeatStatus, "selected">;
  isWindow: boolean;
}

export interface Passenger {
  fullName: string;
  phone: string;
  email?: string;
  idNumber?: string;
}

export interface Booking {
  code: string;
  trip: Trip;
  seats: string[];
  passenger: Passenger;
  paymentMethod: PaymentMethod;
  totalPaidXAF: number;
  status: "confirmed" | "cancelled";
  createdAt: string;
}

export interface DatePrice {
  date: string; // YYYY-MM-DD
  lowestPriceXAF: number;
  availableTrips: number;
}

export interface PopularRoute {
  id: string;
  fromCityId: string;
  fromCityName: string;
  toCityId: string;
  toCityName: string;
  fromPriceXAF: number;
  durationMinutes: number;
  dailyDepartures: number;
}

export interface ExploreDestination {
  cityId: string;
  cityName: string;
  region: string;
  lowestPriceXAF: number;
  durationMinutes: number;
  operatorsCount: number;
}

export interface SearchTripParams {
  from: string;
  to: string;
  date: string;
  pax?: number;
}
