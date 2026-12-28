// ============================================================
// GOYANGI BUS CORE - ONLINE BOOKING API ENTITIES & DTOs
// Matches /api/v1/online/* OpenAPI specification 1:1
// ============================================================

/** Org bus_category.code from search results (e.g. standard, comfort, vip, minibus). */
export type BusClass = string;

/** Amenity code from GET /api/v1/online/amenities (e.g. ac, wifi). */
export type Amenity = string;

/** Public amenity catalog row from GET /api/v1/online/amenities */
export interface AmenityCatalogItem {
  id: string;
  code: string;
  nameEn: string;
  nameFr: string;
  iconKey: string;
  sortOrder: number;
}

export type TripStatus = "scheduled" | "boarding";

export type BookingChannel = "online" | "mobile_app";

export type BookingKind = "booking" | "reservation";

export type PaymentPurpose = "reservation_fee" | "booking_fare" | "reschedule";

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "cancelled"
  | "expired"
  | "completed"
  | "refunded";

export type TicketStatus =
  | "valid"
  | "cancelled"
  | "checked_in"
  | "used"
  | "no_show"
  | "refunded";

export type PaymentMethod = "mobile_money" | "card" | "bank_transfer" | "wallet";

export type PaymentProvider =
  | "mtn_momo"
  | "orange_money"
  | "stripe"
  | "flutterwave"
  | "wallet";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export type PassengerGender = "male" | "female" | "other" | "unspecified";

export type IdDocType = "national_id" | "passport" | "driver_license" | "other";

export type LayoutSeatType =
  | "window"
  | "aisle"
  | "middle"
  | "driver"
  | "standard"
  | "vip"
  | "front"
  | "extra_legroom"
  | string;

export type SortOption = "best" | "cheapest" | "fastest" | "earliest";

export type DeparturePeriod = "morning" | "afternoon" | "evening";

// ---------------- Standard Response Envelopes ----------------

export interface ApiSuccessResponse<T> {
  success: true;
  statusCode: number;
  data: T;
  timestamp: string;
  path: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiPaginatedResponse<T> {
  success: true;
  statusCode: number;
  data: T[];
  meta: PaginationMeta;
  timestamp: string;
  path: string;
}

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  error: string;
  message: string | string[];
  timestamp: string;
  path: string;
}

// ---------------- Reference / UI Directory Types ----------------

export interface City {
  /** Seeded town UUID — use for `GET /online/search` (`fromTownId` / `toTownId`). */
  id: string;
  /** URL-safe town slug (`yaounde`) — use in `?from=` / `?to=` query params. */
  slug: string;
  name: string;
  region: string;
  stations: string[];
  popular?: boolean;
}

/** Public catalog org from GET /api/v1/online/organizations */
export interface Operator {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  allowOnlineReservations: boolean;
}

export interface TripStop {
  id?: string;
  station: string;
  time: string;
  type: "boarding" | "stop" | "dropoff";
  /** Fare from the route origin, in minor units, when the API provides it. */
  fareFromOriginMinor?: number | null;
}

// ---------------- 1. GET /api/v1/online/trips ----------------

export interface SearchOnlineTripsParams {
  originCity?: string;
  destinationCity?: string;
  organizationId?: string;
  dateFrom?: string; // ISO 8601
  dateTo?: string; // ISO 8601
  search?: string;
  page?: number;
  limit?: number;
}

export interface OnlineTrip {
  id: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  routeId: string;
  routeName: string;
  routeCode: string;
  originName: string;
  originCity: string;
  destinationName: string;
  destinationCity: string;
  departureAt: string; // ISO 8601
  /** Route-origin departure when boarding mid-route; sale rules use this instant. */
  tripDepartureAt?: string;
  estimatedArrivalAt: string; // ISO 8601
  estimatedDurationMin: number;
  priceMinor: number; // e.g. 5000 for 5000 XAF
  currency: string; // "XAF"
  seatsTotal: number;
  seatsAvailable: number;
  status: TripStatus;
  busClass: BusClass;
  amenities: Amenity[];

  /** Route origin terminal — gates pay vs reserve-only. */
  originLocationId?: string;
  originOperatingStatus?: "active" | "closed" | "inactive";
  originConnectivity?: "online" | "offline" | "unknown";
  /** Operator accepts paid seat holds online. */
  allowOnlineReservations?: boolean;

  // Optional UI enrichment fields (not required from backend)
  organizationShortName?: string;
  organizationRating?: number;
  organizationReviewCount?: number;
  organizationAccentColor?: string;
  stops?: TripStop[];
  /** Stops between the chosen boarding and drop-off, from GET /online/search. */
  intermediateStopsCount?: number;
  luggagePolicy?: string;
  cancellationPolicy?: string;
  busModel?: string;
}

// ---------------- 2. GET /api/v1/online/trips/:tripId/seats ----------------

export interface LayoutSeat {
  number: string;
  row: number; // 1-indexed
  col: number; // 1-indexed
  type: LayoutSeatType;
}

export interface SeatLayout {
  id: string;
  organizationId: string;
  name: string;
  totalSeats: number;
  rows: number;
  columns: number;
  seats: LayoutSeat[];
  createdAt: string;
  updatedAt: string;
}

export interface OnlineSeatMapResponse {
  tripId: string;
  organizationId: string;
  priceMinor: number;
  currency: string;
  seatsTotal: number;
  seatsBooked: number;
  seatsAvailable: number;
  occupiedSeats: string[];
  /** Pending online holds — not selectable */
  reservedSeats?: string[];
  /** POS counter leases — not selectable */
  leasedSeats?: string[];
  seatPrices?: Record<
    string,
    { seatCategory?: string; priceMinor: number; breakdown?: Record<string, unknown> }
  >;
  /** Org ticket categories with trip fares (not bus class). */
  ticketCategories?: TripTicketCategory[];
  busClass?: string;
  layout: SeatLayout | null;
  originStation?: {
    locationId?: string;
    operatingStatus?: "active" | "closed" | "inactive";
    connectivity?: "online" | "offline" | "unknown";
    isSellable?: boolean;
  };
}

// ---------------- 3. POST /api/v1/online/bookings ----------------

export interface OnlineCustomerInput {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  nationality?: string;
  preferredLanguage?: string;
}

export interface OnlinePassengerInput {
  firstName: string;
  lastName: string;
  seatNumber: string;
  phone?: string;
  gender?: PassengerGender;
  idDocType?: IdDocType;
  idDocNumber?: string;
  boardingStopId?: string;
  alightingStopId?: string;
  luggageCount?: number;
  specialNeeds?: string;
  /** Org ticket category (Classic / VIP / Student…) from trip_fare */
  ticketCategoryId?: string;
}

/** Org-owned fare product available on a trip (from trip_fare × ticket_category). */
export interface TripTicketCategory {
  id: string;
  name: string;
  code: string;
  color: string;
  sortOrder: number;
  priceMinor: number;
  currency: string;
}

export interface OnlineFlutterwaveCardInput {
  number: string;
  expiry_month: string;
  expiry_year: string;
  cvv: string;
}

export interface OnlinePaymentInput {
  method: PaymentMethod;
  provider?: PaymentProvider;
  phoneNumber?: string;
  email?: string;
  customerName?: string;
  card?: OnlineFlutterwaveCardInput;
  returnUrl?: string;
}

export interface CreateOnlineBookingInput {
  tripId: string;
  organizationId?: string;
  channel?: BookingChannel;
  customer: OnlineCustomerInput;
  passengers: OnlinePassengerInput[];
  payment?: OnlinePaymentInput;
  /** reserve = hold seats without payment; book = pay now */
  mode?: "reserve" | "book";
  holdMinutes?: number; // 60..10080 (org hold window; omit to use agency setting)
  idempotencyKey?: string;
  /** Browser session id from `/live` seat soft-holds */
  softHoldHolderId?: string;
  /** Admin-assigned promocode for the signed-in account */
  promoCode?: string;
  notes?: string;
}

export interface AccountPromoItem {
  assignmentId: string;
  code: string;
  label: string | null;
  discountMinor: number;
  currency: string;
  expiresAt: string | null;
  redeemedAt: string | null;
}

export interface UpdateOnlinePendingBookingInput {
  contact: string;
  customer: OnlineCustomerInput;
  passengers: OnlinePassengerInput[];
  notes?: string;
}

export interface ConfirmOnlineReservationInput {
  contact: string;
  payment: OnlinePaymentInput;
}

/** GET /online/bookings/verify — read-only, no contact / PII. */
export type BookingVerifyKind = "reservation" | "confirmed" | "invalid";
export type BookingVerifyReason =
  | "not_found"
  | "fee_unpaid"
  | "awaiting_payment"
  | "expired"
  | "cancelled"
  | "refunded"
  | "trip_departed"
  | "trip_cancelled"
  | "not_boardable"
  | "replaced";

export interface OnlineBookingVerifyResult {
  code: string;
  found: boolean;
  valid: boolean;
  kind: BookingVerifyKind;
  reason: BookingVerifyReason | null;
  reference: string | null;
  reservationActive: boolean;
  bookingKind?: BookingKind | null;
  bookingStatus: BookingStatus | null;
  expiresAt: string | null;
  paymentWindowExpiresAt?: string | null;
  tripSummary: {
    origin: string;
    destination: string | null;
    departureAt: string;
    routeName: string;
  } | null;
  seats: string[];
}

export interface OnlineCustomer {
  id: string;
  organizationId: string;
  userId: string | null;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  nationality: string | null;
  preferredLanguage: string;
  isGuest: boolean;
  isBlocked: boolean;
}

/** Where and when a passenger gets on or off. */
export interface RidePoint {
  name: string;
  city: string;
  at: string | null;
}

export interface OnlineTicket {
  boarding?: RidePoint | null;
  alighting?: RidePoint | null;
  id: string;
  organizationId: string;
  bookingId: string;
  tripId: string;
  passengerId: string;
  seatNumber: string;
  boardingStopId: string | null;
  alightingStopId: string | null;
  fareMinor: number;
  luggageCount: number;
  qrCode: string; // e.g. "TKT-A1B2C3D4E5"
  status: TicketStatus;
  checkedInAt: string | null;
  checkedInByMemberId: string | null;
  createdAt: string;
  updatedAt: string;
  passengerName: string;
  passengerPhone: string | null;
  departureAt: string;
  tripStatus?: string;
  routeName: string;
  routeCode: string;
}

export interface OnlinePayment {
  id: string;
  organizationId: string;
  bookingId: string;
  locationId: string | null;
  recordedByMemberId: string | null;
  method: PaymentMethod;
  status: PaymentStatus;
  amountMinor: number;
  currency: string;
  provider: PaymentProvider | null;
  providerReference: string | null;
  idempotencyKey: string | null;
  failureReason: string | null;
  metadata: Record<string, unknown>;
  paidAt: string | null;
  refundedMinor: number;
  purpose?: PaymentPurpose | null;
  createdAt: string;
  updatedAt: string;
}

export interface OnlineBookingDetail {
  id: string;
  organizationId: string;
  reference: string; // e.g. "BK-8F3K2A"
  customerId: string;
  soldAtLocationId: string | null;
  soldByMemberId: string | null;
  channel: BookingChannel;
  /** booking = pay now, reservation = seat hold (pay fare later) */
  kind?: BookingKind;
  status: BookingStatus;
  totalMinor: number;
  serviceFeeMinor: number;
  discountMinor: number;
  currency: string;
  expiresAt: string | null;
  paymentWindowExpiresAt?: string | null;
  amountDueToBookMinor?: number;
  idempotencyKey: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  reservationFeeMinor?: number;
  bookingFeeMinor?: number;
  reservationActive?: boolean;
  customer: OnlineCustomer;
  tickets: OnlineTicket[];
  payments: OnlinePayment[];
  itineraryId?: string | null;
  agentId?: string | null;
  changes?: BookingChange[];
  reschedule?: ChangeAvailability | null;
  refunds?: BookingRefund[];
}

export type ChangeBlockReason =
  | "reschedule_disabled"
  | "self_service_disabled"
  | "channel_not_online"
  | "itinerary_excluded"
  | "booking_not_confirmed"
  | "change_pending"
  | "no_tickets"
  | "trip_departed"
  | "reschedule_cutoff"
  | "max_changes_reached";

export interface ChangeAvailability {
  allowed: boolean;
  reason: ChangeBlockReason | null;
  message: string | null;
  waived: boolean;
  maxChangesPerTicket: number;
  cutoffMinutes: number;
  tickets: Array<{
    ticketId: string;
    changesUsed: number;
    reason: ChangeBlockReason | null;
  }>;
}

export interface BookingChangeTicket {
  ticketId: string;
  fromSeat: string;
  toSeat: string;
  oldFareMinor: number;
  newFareMinor: number;
  feeMinor: number;
  fareDifferenceMinor: number;
  oldCode?: string | null;
  newCode?: string | null;
}

export interface BookingChange {
  id: string;
  bookingId: string;
  status: "pending_payment" | "applied" | "failed" | "expired" | "cancelled";
  fromTripId: string;
  toTripId: string;
  fromDepartureAt: string;
  toDepartureAt: string;
  tickets: BookingChangeTicket[];
  oldFareMinor: number;
  newFareMinor: number;
  feeMinor: number;
  fareDifferenceMinor: number;
  totalMinor: number;
  currency: string;
  waived: boolean;
  paymentId: string | null;
  paymentMethod: string | null;
  source: "staff" | "pos" | "online";
  failureReason: string | null;
  expiresAt: string | null;
  appliedAt: string | null;
  createdAt: string;
}

export interface BookingRefund {
  id: string;
  amountMinor: number;
  currency: string;
  method: string;
  status: "pending" | "paid";
  paidAt: string | null;
  createdAt: string;
}

export interface OnlinePaymentSummary {
  id: string;
  status: PaymentStatus;
  method: PaymentMethod;
  amountMinor: number;
  currency: string;
  provider: PaymentProvider | null;
  providerReference: string | null;
  failureReason?: string | null;
  purpose?: PaymentPurpose | null;
}

export interface CreateOnlineBookingResponse {
  booking: OnlineBookingDetail;
  payment: OnlinePaymentSummary | null;
  checkoutUrl: string | null;
  instructions: string | null;
}

// ---------------- 5. POST /api/v1/online/bookings/:reference/cancel ----------------

export interface CancelOnlineBookingInput {
  contact: string;
  reason?: string;
  /** Subset of tickets; all of them when omitted. */
  ticketIds?: string[];
}

// ---------------- UI Helpers ----------------

export interface DatePrice {
  date: string; // YYYY-MM-DD
  lowestPriceMinor: number;
  availableTrips: number;
}

export interface PopularRoute {
  id: string;
  fromCityId: string;
  fromCityName: string;
  toCityId: string;
  toCityName: string;
  fromPriceMinor: number;
  durationMinutes: number;
  dailyDepartures: number;
}

export interface ExploreDestination {
  cityId: string;
  cityName: string;
  region: string;
  lowestPriceMinor: number;
  durationMinutes: number;
  operatorsCount: number;
}

// -----------------------------------------------------------------------------
// 11. Client Auth & Account Entities (CLIENT_AUTH_NEXTJS.md)
// -----------------------------------------------------------------------------

export interface AccountUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  phoneNumber: string | null;
  phoneNumberVerified: boolean;
  image: string | null;
  createdAt: string;
}

export interface AccountBookingItem {
  id: string;
  reference: string;
  kind?: BookingKind;
  status: BookingStatus;
  /** Leg of a connecting journey: open and pay it with this `IT-` reference. */
  itineraryReference?: string | null;
  expiresAt?: string | null;
  channel: BookingChannel;
  totalMinor: number;
  currency: string;
  createdAt: string;
}

export interface AccountTicketItem {
  boarding?: RidePoint | null;
  alighting?: RidePoint | null;
  id: string;
  bookingId: string;
  seatNumber: string;
  fareMinor: number;
  qrCode: string;
  status: TicketStatus;
  departureAt: string;
  routeCode: string;
  routeName: string;
}

export interface AccountPaymentItem {
  id: string;
  bookingId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amountMinor: number;
  currency: string;
  paidAt: string | null;
  createdAt: string;
}
