import type {
  Amenity,
  BusClass,
  City,
  ExploreDestination,
  LayoutSeat,
  OnlineBookingDetail,
  OnlineSeatMapResponse,
  OnlineTrip,
  Operator,
  PopularRoute,
} from "@/lib/types";
import { addDaysISO, getTodayISO } from "@/lib/utils";

export const DEFAULT_ONLINE_TICKET_FEE_MINOR = 300;

export const CITIES: City[] = [
  {
    id: "douala",
    name: "Douala",
    region: "Littoral",
    stations: ["Gare Routière de Bonabéri", "Bepanda", "Mboppi", "Akwa Terminal"],
    popular: true,
  },
  {
    id: "yaounde",
    name: "Yaoundé",
    region: "Centre",
    stations: ["Gare de Mvan", "Nsam", "Etoudi", "Biyem-Assi"],
    popular: true,
  },
  {
    id: "bafoussam",
    name: "Bafoussam",
    region: "West",
    stations: ["Marché B", "Carrefour Total", "Tamdja"],
    popular: true,
  },
  {
    id: "bamenda",
    name: "Bamenda",
    region: "North-West",
    stations: ["Nkwen Park", "Mile 4", "Commercial Ave"],
    popular: true,
  },
  {
    id: "buea",
    name: "Buea",
    region: "South-West",
    stations: ["Mile 17 Park", "Molyko Junction"],
    popular: true,
  },
  {
    id: "limbe",
    name: "Limbe",
    region: "South-West",
    stations: ["Mile 4 Motor Park", "Half Mile"],
  },
  {
    id: "kribi",
    name: "Kribi",
    region: "South",
    stations: ["Gare Routière Kribi", "Mpalla"],
    popular: true,
  },
  {
    id: "garoua",
    name: "Garoua",
    region: "North",
    stations: ["Yelwa Park", "Roumdé Adjia"],
  },
];

export const OPERATORS: Operator[] = [
  {
    id: "org_finexs",
    slug: "finexs-voyages",
    name: "Finexs Voyages",
    shortName: "FX",
    rating: 4.8,
    reviewCount: 1420,
    accentColor: "#1D4ED8",
    verified: true,
    fleetSize: 48,
    onlineTicketFeeMinor: 300,
  },
  {
    id: "org_general",
    slug: "general-express",
    name: "General Express",
    shortName: "GE",
    rating: 4.7,
    reviewCount: 1890,
    accentColor: "#047857",
    verified: true,
    fleetSize: 64,
    onlineTicketFeeMinor: 300,
  },
  {
    id: "org_touristique",
    slug: "touristique-express",
    name: "Touristique Express",
    shortName: "TE",
    rating: 4.6,
    reviewCount: 980,
    accentColor: "#B45309",
    verified: true,
    fleetSize: 35,
    onlineTicketFeeMinor: 300,
  },
  {
    id: "org_musango",
    slug: "musango-bus",
    name: "Musango Bus",
    shortName: "MB",
    rating: 4.5,
    reviewCount: 740,
    accentColor: "#7C3AED",
    verified: true,
    fleetSize: 28,
    onlineTicketFeeMinor: 300,
  },
  {
    id: "org_garant",
    slug: "garant-express",
    name: "Garant Express",
    shortName: "GX",
    rating: 4.6,
    reviewCount: 620,
    accentColor: "#DC2626",
    verified: true,
    fleetSize: 31,
    onlineTicketFeeMinor: 300,
  },
  {
    id: "org_mentravel",
    slug: "men-travel",
    name: "Men Travel",
    shortName: "MT",
    rating: 4.7,
    reviewCount: 510,
    accentColor: "#0F766E",
    verified: true,
    fleetSize: 22,
    onlineTicketFeeMinor: 300,
  },
];

export const POPULAR_ROUTES: PopularRoute[] = [
  {
    id: "dla-yde",
    fromCityId: "douala",
    fromCityName: "Douala",
    toCityId: "yaounde",
    toCityName: "Yaoundé",
    fromPriceMinor: 5000,
    durationMinutes: 215,
    dailyDepartures: 24,
  },
  {
    id: "yde-bfm",
    fromCityId: "yaounde",
    fromCityName: "Yaoundé",
    toCityId: "bafoussam",
    toCityName: "Bafoussam",
    fromPriceMinor: 6500,
    durationMinutes: 270,
    dailyDepartures: 14,
  },
  {
    id: "dla-bfm",
    fromCityId: "douala",
    fromCityName: "Douala",
    toCityId: "bafoussam",
    toCityName: "Bafoussam",
    fromPriceMinor: 5500,
    durationMinutes: 240,
    dailyDepartures: 16,
  },
  {
    id: "dla-kribi",
    fromCityId: "douala",
    fromCityName: "Douala",
    toCityId: "kribi",
    toCityName: "Kribi",
    fromPriceMinor: 4500,
    durationMinutes: 165,
    dailyDepartures: 10,
  },
  {
    id: "dla-buea",
    fromCityId: "douala",
    fromCityName: "Douala",
    toCityId: "buea",
    toCityName: "Buea",
    fromPriceMinor: 2500,
    durationMinutes: 95,
    dailyDepartures: 20,
  },
  {
    id: "yde-bamenda",
    fromCityId: "yaounde",
    fromCityName: "Yaoundé",
    toCityId: "bamenda",
    toCityName: "Bamenda",
    fromPriceMinor: 8000,
    durationMinutes: 360,
    dailyDepartures: 8,
  },
];

const ROUTE_BASE: Record<string, { price: number; duration: number }> = {
  "douala-yaounde": { price: 5000, duration: 215 },
  "douala-bafoussam": { price: 5500, duration: 240 },
  "douala-bamenda": { price: 7500, duration: 330 },
  "douala-buea": { price: 2500, duration: 95 },
  "douala-limbe": { price: 2500, duration: 105 },
  "douala-kribi": { price: 4500, duration: 165 },
  "douala-garoua": { price: 18000, duration: 780 },
  "yaounde-bafoussam": { price: 6500, duration: 270 },
  "yaounde-bamenda": { price: 8000, duration: 360 },
  "yaounde-buea": { price: 6500, duration: 280 },
  "yaounde-limbe": { price: 7000, duration: 295 },
  "yaounde-kribi": { price: 5500, duration: 210 },
  "yaounde-garoua": { price: 16500, duration: 720 },
  "bafoussam-bamenda": { price: 3000, duration: 110 },
  "buea-limbe": { price: 1500, duration: 45 },
};

const CITY_CODES: Record<string, string> = {
  douala: "DLA",
  yaounde: "YAO",
  bafoussam: "BFM",
  bamenda: "BMD",
  buea: "BUE",
  limbe: "LMB",
  kribi: "KBI",
  garoua: "GOU",
};

function getRouteMetrics(fromId: string, toId: string): { price: number; duration: number } {
  const key1 = `${fromId}-${toId}`;
  const key2 = `${toId}-${fromId}`;
  if (ROUTE_BASE[key1]) return ROUTE_BASE[key1];
  if (ROUTE_BASE[key2]) return ROUTE_BASE[key2];
  return { price: 6000, duration: 240 };
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function buildIsoTimestamp(dateISO: string, hhmm: string): string {
  // Cameroon is UTC+1 (WAT)
  return new Date(`${dateISO}T${hhmm}:00+01:00`).toISOString();
}

function addMinutesIso(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60 * 1000).toISOString();
}

function formatHHMMWat(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Douala",
  }).format(new Date(iso));
}

const DEPARTURE_SLOTS: {
  time: string;
  operatorIdx: number;
  busClass: BusClass;
  priceMult: number;
  durOffset: number;
  amenities: Amenity[];
  busModel: string;
}[] = [
  {
    time: "06:00",
    operatorIdx: 0,
    busClass: "vip",
    priceMult: 1.4,
    durOffset: -15,
    amenities: ["ac", "wifi", "usb", "reclining", "snacks"],
    busModel: "Yutong ZK6122H9 VIP Coach",
  },
  {
    time: "07:15",
    operatorIdx: 1,
    busClass: "standard",
    priceMult: 1.0,
    durOffset: 10,
    amenities: ["ac", "usb"],
    busModel: "Higer KLQ6129Q Standard",
  },
  {
    time: "08:30",
    operatorIdx: 5,
    busClass: "vip",
    priceMult: 1.5,
    durOffset: -20,
    amenities: ["ac", "wifi", "usb", "toilet", "reclining", "snacks"],
    busModel: "Mercedes-Benz Travego VIP",
  },
  {
    time: "10:00",
    operatorIdx: 2,
    busClass: "standard",
    priceMult: 1.05,
    durOffset: 5,
    amenities: ["ac", "usb", "reclining"],
    busModel: "King Long XMQ6127",
  },
  {
    time: "12:30",
    operatorIdx: 3,
    busClass: "standard",
    priceMult: 0.95,
    durOffset: 20,
    amenities: ["ac"],
    busModel: "Yutong Classic 55-Seater",
  },
  {
    time: "14:00",
    operatorIdx: 0,
    busClass: "vip",
    priceMult: 1.35,
    durOffset: -10,
    amenities: ["ac", "wifi", "usb", "reclining"],
    busModel: "Yutong ZK6122H9 VIP Coach",
  },
  {
    time: "16:30",
    operatorIdx: 4,
    busClass: "standard",
    priceMult: 1.0,
    durOffset: 0,
    amenities: ["ac", "usb", "reclining"],
    busModel: "Golden Dragon Navigator",
  },
  {
    time: "19:00",
    operatorIdx: 1,
    busClass: "vip",
    priceMult: 1.45,
    durOffset: -15,
    amenities: ["ac", "wifi", "usb", "toilet", "reclining"],
    busModel: "Higer Executive Sleeper",
  },
  {
    time: "21:30",
    operatorIdx: 2,
    busClass: "vip",
    priceMult: 1.3,
    durOffset: -5,
    amenities: ["ac", "usb", "reclining", "snacks"],
    busModel: "Yutong Night Express",
  },
];

export function resolveCityByIdOrName(query?: string): City | undefined {
  if (!query) return undefined;
  const norm = query
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return CITIES.find((c) => {
    const cName = c.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    return c.id === norm || cName.includes(norm) || norm.includes(cName);
  });
}

export function generateTripsForRoute(
  fromCityId: string,
  toCityId: string,
  date: string
): OnlineTrip[] {
  const fromCity = resolveCityByIdOrName(fromCityId) ?? CITIES[0];
  const toCity =
    resolveCityByIdOrName(toCityId) ??
    CITIES.find((c) => c.id !== fromCity.id) ??
    CITIES[1];

  const base = getRouteMetrics(fromCity.id, toCity.id);
  const dateSeed = hashString(`${fromCity.id}-${toCity.id}-${date}`);
  const dayOfWeek = new Date(`${date}T12:00:00`).getDay();
  const dayPriceDelta =
    dayOfWeek === 2 || dayOfWeek === 3
      ? -500
      : dayOfWeek === 5 || dayOfWeek === 0
      ? 500
      : 0;

  const routeCode = `${CITY_CODES[fromCity.id] ?? "CM1"}-${CITY_CODES[toCity.id] ?? "CM2"}`;

  return DEPARTURE_SLOTS.map((slot, idx) => {
    const operator = OPERATORS[(slot.operatorIdx + (dateSeed % 2)) % OPERATORS.length];
    const estimatedDurationMin = Math.max(45, base.duration + slot.durOffset);
    const priceMinor = Math.max(
      1500,
      Math.round((base.price * slot.priceMult) / 500) * 500 + dayPriceDelta
    );
    const seatsTotal = slot.busClass === "vip" ? 36 : 45;
    const seatsAvailable = Math.max(2, ((dateSeed + idx * 7) % (seatsTotal - 6)) + 2);
    const originName = fromCity.stations[idx % fromCity.stations.length];
    const destinationName = toCity.stations[idx % toCity.stations.length];
    const departureAt = buildIsoTimestamp(date, slot.time);
    const estimatedArrivalAt = addMinutesIso(departureAt, estimatedDurationMin);
    const midTimeIso = addMinutesIso(departureAt, Math.floor(estimatedDurationMin / 2));

    return {
      id: `trip_${fromCity.id}_${toCity.id}_${date}_${idx}`,
      organizationId: operator.id,
      organizationName: operator.name,
      organizationSlug: operator.slug,
      routeId: `route_${fromCity.id}_${toCity.id}`,
      routeName: `${fromCity.name} - ${toCity.name} Express`,
      routeCode,
      originName,
      originCity: fromCity.name,
      destinationName,
      destinationCity: toCity.name,
      departureAt,
      estimatedArrivalAt,
      estimatedDurationMin,
      priceMinor,
      currency: "XAF",
      seatsTotal,
      seatsAvailable,
      status: "scheduled",
      busClass: slot.busClass,
      amenities: slot.amenities,

      organizationShortName: operator.shortName,
      organizationRating: operator.rating,
      organizationReviewCount: operator.reviewCount,
      organizationAccentColor: operator.accentColor,
      stops: [
        {
          id: `stop_${idx}_0`,
          station: `${fromCity.name}, ${originName}`,
          time: formatHHMMWat(departureAt),
          type: "boarding",
        },
        ...(estimatedDurationMin > 180
          ? [
              {
                id: `stop_${idx}_1`,
                station: "Edéa / Rest Stop (15 min)",
                time: formatHHMMWat(midTimeIso),
                type: "stop" as const,
              },
            ]
          : []),
        {
          id: `stop_${idx}_2`,
          station: `${toCity.name}, ${destinationName}`,
          time: formatHHMMWat(estimatedArrivalAt),
          type: "dropoff",
        },
      ],
      luggagePolicy:
        slot.busClass === "vip"
          ? "1 carry-on + 2 checked bags (up to 30kg) included"
          : "1 carry-on + 1 checked bag (up to 20kg) included",
      cancellationPolicy:
        "Cancel online before departure to release your seats immediately.",
      busModel: slot.busModel,
    };
  });
}

export function generateSeatMapResponse(trip: OnlineTrip): OnlineSeatMapResponse {
  const seed = hashString(trip.id);
  const isVip = trip.busClass === "vip";
  const rows = 9;
  const columns = isVip ? 4 : 5;
  const letters = isVip ? ["A", "B", "C", "D"] : ["A", "B", "C", "D", "E"];

  const seats: LayoutSeat[] = [];
  const occupiedSeats: string[] = [];

  for (let row = 1; row <= rows; row++) {
    for (let col = 1; col <= columns; col++) {
      const seatNumber = `${row}${letters[col - 1]}`;
      let type: LayoutSeat["type"] = "aisle";
      if (col === 1 || col === columns) {
        type = "window";
      } else if (!isVip && col === 4) {
        type = "middle";
      }

      seats.push({
        number: seatNumber,
        row,
        col,
        type,
      });

      const r = (seed + row * 17 + col * 31) % 100;
      if (r < 34) {
        occupiedSeats.push(seatNumber);
      }
    }
  }

  const seatsTotal = seats.length;
  const seatsBooked = occupiedSeats.length;

  return {
    tripId: trip.id,
    organizationId: trip.organizationId,
    priceMinor: trip.priceMinor,
    currency: trip.currency,
    seatsTotal,
    seatsBooked,
    seatsAvailable: Math.max(0, seatsTotal - seatsBooked),
    occupiedSeats,
    layout: {
      id: `layout_${trip.organizationId}_${isVip ? "2x2" : "2x3"}`,
      organizationId: trip.organizationId,
      name: isVip ? `2x2 - ${seatsTotal} seats` : `2x3 - ${seatsTotal} seats`,
      totalSeats: seatsTotal,
      rows,
      columns,
      seats,
      createdAt: "2026-11-01T10:00:00.000Z",
      updatedAt: "2026-11-01T10:00:00.000Z",
    },
  };
}

export function getExploreFromCity(fromCityId: string): ExploreDestination[] {
  return CITIES.filter((c) => c.id !== fromCityId).map((city) => {
    const metrics = getRouteMetrics(fromCityId, city.id);
    return {
      cityId: city.id,
      cityName: city.name,
      region: city.region,
      lowestPriceMinor: metrics.price,
      durationMinutes: metrics.duration,
      operatorsCount: 3 + (hashString(city.id) % 4),
    };
  });
}

export function getInitialDemoBookings(): OnlineBookingDetail[] {
  const tomorrow = addDaysISO(getTodayISO(), 1);
  const sampleTrip = generateTripsForRoute("douala", "yaounde", tomorrow)[0];
  const now = new Date().toISOString();
  const serviceFeeMinor = DEFAULT_ONLINE_TICKET_FEE_MINOR * 2;
  const totalMinor = sampleTrip.priceMinor * 2 + serviceFeeMinor;

  return [
    {
      id: "bk_demo_001",
      organizationId: sampleTrip.organizationId,
      reference: "BK-8F3K2A",
      customerId: "cust_demo_001",
      soldAtLocationId: null,
      soldByMemberId: null,
      channel: "online",
      status: "confirmed",
      totalMinor,
      serviceFeeMinor,
      discountMinor: 0,
      currency: "XAF",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      idempotencyKey: "idem-demo-8f3k2a",
      cancelledAt: null,
      cancelReason: null,
      notes: "Window seat requested",
      createdAt: now,
      updatedAt: now,
      customer: {
        id: "cust_demo_001",
        organizationId: sampleTrip.organizationId,
        userId: null,
        firstName: "Marie",
        lastName: "Tchoupo",
        email: "marie@example.com",
        phone: "+237677123456",
        nationality: "CM",
        preferredLanguage: "fr",
        isGuest: true,
        isBlocked: false,
      },
      tickets: [
        {
          id: "tkt_demo_001",
          organizationId: sampleTrip.organizationId,
          bookingId: "bk_demo_001",
          tripId: sampleTrip.id,
          passengerId: "pax_demo_001",
          seatNumber: "3A",
          boardingStopId: null,
          alightingStopId: null,
          fareMinor: sampleTrip.priceMinor,
          luggageCount: 1,
          qrCode: "TKT-A1B2C3D4E5",
          status: "valid",
          checkedInAt: null,
          checkedInByMemberId: null,
          createdAt: now,
          updatedAt: now,
          passengerName: "Marie Tchoupo",
          passengerPhone: "+237677123456",
          departureAt: sampleTrip.departureAt,
          routeName: sampleTrip.routeName,
          routeCode: sampleTrip.routeCode,
        },
        {
          id: "tkt_demo_002",
          organizationId: sampleTrip.organizationId,
          bookingId: "bk_demo_001",
          tripId: sampleTrip.id,
          passengerId: "pax_demo_002",
          seatNumber: "3B",
          boardingStopId: null,
          alightingStopId: null,
          fareMinor: sampleTrip.priceMinor,
          luggageCount: 0,
          qrCode: "TKT-F6G7H8J9K0",
          status: "valid",
          checkedInAt: null,
          checkedInByMemberId: null,
          createdAt: now,
          updatedAt: now,
          passengerName: "Paul Tchoupo",
          passengerPhone: "+237677123456",
          departureAt: sampleTrip.departureAt,
          routeName: sampleTrip.routeName,
          routeCode: sampleTrip.routeCode,
        },
      ],
      payments: [
        {
          id: "pay_demo_001",
          organizationId: sampleTrip.organizationId,
          bookingId: "bk_demo_001",
          locationId: null,
          recordedByMemberId: null,
          method: "mobile_money",
          status: "paid",
          amountMinor: totalMinor,
          currency: "XAF",
          provider: "mtn_momo",
          providerReference: "ext_ref_8f3k2a",
          idempotencyKey: "pay:idem-demo-8f3k2a",
          failureReason: null,
          metadata: {},
          paidAt: now,
          refundedMinor: 0,
          createdAt: now,
          updatedAt: now,
        },
      ],
    },
  ];
}
