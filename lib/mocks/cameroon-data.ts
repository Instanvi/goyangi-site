import type {
  Amenity,
  Booking,
  BusClass,
  City,
  ExploreDestination,
  Operator,
  PopularRoute,
  Seat,
  Trip,
} from "@/lib/types";
import { addDaysISO, getTodayISO } from "@/lib/utils";

export const CITIES: City[] = [
  {
    id: "douala",
    name: "Douala",
    region: "Littoral",
    stations: ["Bepanda", "Mboppi", "Bonabéri", "Akwa Terminal"],
    popular: true,
  },
  {
    id: "yaounde",
    name: "Yaoundé",
    region: "Centre",
    stations: ["Mvan", "Nsam", "Etoudi", "Biyem-Assi"],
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
    id: "finexs",
    name: "Finexs Voyages",
    shortName: "FX",
    rating: 4.8,
    reviewCount: 1420,
    accentColor: "#1D4ED8",
    verified: true,
    fleetSize: 48,
  },
  {
    id: "general",
    name: "General Express",
    shortName: "GE",
    rating: 4.7,
    reviewCount: 1890,
    accentColor: "#047857",
    verified: true,
    fleetSize: 64,
  },
  {
    id: "touristique",
    name: "Touristique Express",
    shortName: "TE",
    rating: 4.6,
    reviewCount: 980,
    accentColor: "#B45309",
    verified: true,
    fleetSize: 35,
  },
  {
    id: "musango",
    name: "Musango Bus",
    shortName: "MB",
    rating: 4.5,
    reviewCount: 740,
    accentColor: "#7C3AED",
    verified: true,
    fleetSize: 28,
  },
  {
    id: "garant",
    name: "Garant Express",
    shortName: "GX",
    rating: 4.6,
    reviewCount: 620,
    accentColor: "#DC2626",
    verified: true,
    fleetSize: 31,
  },
  {
    id: "mentravel",
    name: "Men Travel",
    shortName: "MT",
    rating: 4.7,
    reviewCount: 510,
    accentColor: "#0F766E",
    verified: true,
    fleetSize: 22,
  },
];

export const POPULAR_ROUTES: PopularRoute[] = [
  {
    id: "dla-yde",
    fromCityId: "douala",
    fromCityName: "Douala",
    toCityId: "yaounde",
    toCityName: "Yaoundé",
    fromPriceXAF: 5000,
    durationMinutes: 215,
    dailyDepartures: 24,
  },
  {
    id: "yde-bfm",
    fromCityId: "yaounde",
    fromCityName: "Yaoundé",
    toCityId: "bafoussam",
    toCityName: "Bafoussam",
    fromPriceXAF: 6500,
    durationMinutes: 270,
    dailyDepartures: 14,
  },
  {
    id: "dla-bfm",
    fromCityId: "douala",
    fromCityName: "Douala",
    toCityId: "bafoussam",
    toCityName: "Bafoussam",
    fromPriceXAF: 5500,
    durationMinutes: 240,
    dailyDepartures: 16,
  },
  {
    id: "dla-kribi",
    fromCityId: "douala",
    fromCityName: "Douala",
    toCityId: "kribi",
    toCityName: "Kribi",
    fromPriceXAF: 4500,
    durationMinutes: 165,
    dailyDepartures: 10,
  },
  {
    id: "dla-buea",
    fromCityId: "douala",
    fromCityName: "Douala",
    toCityId: "buea",
    toCityName: "Buea",
    fromPriceXAF: 2500,
    durationMinutes: 95,
    dailyDepartures: 20,
  },
  {
    id: "yde-bamenda",
    fromCityId: "yaounde",
    fromCityName: "Yaoundé",
    toCityId: "bamenda",
    toCityName: "Bamenda",
    fromPriceXAF: 8000,
    durationMinutes: 360,
    dailyDepartures: 8,
  },
];

// Base route distance/price matrix (in XAF & minutes)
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

function addMinutesToTime(time: string, minsToAdd: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + minsToAdd;
  const newH = Math.floor((total % 1440) / 60);
  const newM = total % 60;
  return `${String(newH).padStart(2, "0")}:${String(newM).padStart(2, "0")}`;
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
    busClass: "VIP",
    priceMult: 1.4,
    durOffset: -15,
    amenities: ["ac", "wifi", "usb", "reclining", "snacks"],
    busModel: "Yutong ZK6122H9 VIP Coach",
  },
  {
    time: "07:15",
    operatorIdx: 1,
    busClass: "Standard",
    priceMult: 1.0,
    durOffset: 10,
    amenities: ["ac", "usb"],
    busModel: "Higer KLQ6129Q Standard",
  },
  {
    time: "08:30",
    operatorIdx: 5,
    busClass: "VIP",
    priceMult: 1.5,
    durOffset: -20,
    amenities: ["ac", "wifi", "usb", "toilet", "reclining", "snacks"],
    busModel: "Mercedes-Benz Travego VIP",
  },
  {
    time: "10:00",
    operatorIdx: 2,
    busClass: "Standard",
    priceMult: 1.05,
    durOffset: 5,
    amenities: ["ac", "usb", "reclining"],
    busModel: "King Long XMQ6127",
  },
  {
    time: "12:30",
    operatorIdx: 3,
    busClass: "Standard",
    priceMult: 0.95,
    durOffset: 20,
    amenities: ["ac"],
    busModel: "Yutong Classic 55-Seater",
  },
  {
    time: "14:00",
    operatorIdx: 0,
    busClass: "VIP",
    priceMult: 1.35,
    durOffset: -10,
    amenities: ["ac", "wifi", "usb", "reclining"],
    busModel: "Yutong ZK6122H9 VIP Coach",
  },
  {
    time: "16:30",
    operatorIdx: 4,
    busClass: "Standard",
    priceMult: 1.0,
    durOffset: 0,
    amenities: ["ac", "usb", "reclining"],
    busModel: "Golden Dragon Navigator",
  },
  {
    time: "19:00",
    operatorIdx: 1,
    busClass: "VIP",
    priceMult: 1.45,
    durOffset: -15,
    amenities: ["ac", "wifi", "usb", "toilet", "reclining"],
    busModel: "Higer Executive Sleeper",
  },
  {
    time: "21:30",
    operatorIdx: 2,
    busClass: "VIP",
    priceMult: 1.3,
    durOffset: -5,
    amenities: ["ac", "usb", "reclining", "snacks"],
    busModel: "Yutong Night Express",
  },
];

export function generateTripsForRoute(
  fromCityId: string,
  toCityId: string,
  date: string
): Trip[] {
  const fromCity = CITIES.find((c) => c.id === fromCityId) ?? CITIES[0];
  const toCity =
    CITIES.find((c) => c.id === toCityId) ??
    CITIES.find((c) => c.id !== fromCity.id) ??
    CITIES[1];

  const base = getRouteMetrics(fromCity.id, toCity.id);
  const dateSeed = hashString(`${fromCity.id}-${toCity.id}-${date}`);

  return DEPARTURE_SLOTS.map((slot, idx) => {
    const operator = OPERATORS[(slot.operatorIdx + (dateSeed % 2)) % OPERATORS.length];
    const durationMinutes = Math.max(45, base.duration + slot.durOffset);
    const rawPrice = Math.round((base.price * slot.priceMult) / 500) * 500;
    const totalSeats = slot.busClass === "VIP" ? 36 : 45;
    const seatsLeft = Math.max(2, ((dateSeed + idx * 7) % (totalSeats - 6)) + 2);
    const boardingPoint = fromCity.stations[idx % fromCity.stations.length];
    const dropoffPoint = toCity.stations[idx % toCity.stations.length];
    const arrivalTime = addMinutesToTime(slot.time, durationMinutes);
    const midTime = addMinutesToTime(slot.time, Math.floor(durationMinutes / 2));

    return {
      id: `trip_${fromCity.id}_${toCity.id}_${date}_${idx}`,
      operatorId: operator.id,
      operator,
      fromCityId: fromCity.id,
      fromCityName: fromCity.name,
      toCityId: toCity.id,
      toCityName: toCity.name,
      boardingPoint,
      dropoffPoint,
      date,
      departureTime: slot.time,
      arrivalTime,
      durationMinutes,
      busClass: slot.busClass,
      priceXAF: rawPrice,
      seatsLeft,
      totalSeats,
      amenities: slot.amenities,
      stops: [
        { station: `${fromCity.name} — ${boardingPoint}`, time: slot.time, type: "boarding" },
        ...(durationMinutes > 180
          ? [{ station: "Edéa / Rest Stop (15 min)", time: midTime, type: "stop" as const }]
          : []),
        { station: `${toCity.name} — ${dropoffPoint}`, time: arrivalTime, type: "dropoff" },
      ],
      luggagePolicy:
        slot.busClass === "VIP"
          ? "1 carry-on + 2 checked bags (up to 30kg) included"
          : "1 carry-on + 1 checked bag (up to 20kg) included",
      cancellationPolicy: "Free reschedule up to 2h before departure. 80% refund on cancellation.",
      busModel: slot.busModel,
      layoutType: slot.busClass === "VIP" ? "2x2" : "2x3",
    };
  });
}

export function generateSeatMap(trip: Trip): Seat[] {
  const seed = hashString(trip.id);
  const is2x2 = trip.layoutType === "2x2";
  const rows = is2x2 ? 9 : 9;
  const cols = is2x2 ? [0, 1, 3, 4] : [0, 1, 3, 4, 5];
  const letters = is2x2 ? ["A", "B", "C", "D"] : ["A", "B", "C", "D", "E"];
  const seats: Seat[] = [];

  for (let row = 1; row <= rows; row++) {
    cols.forEach((col, cIdx) => {
      const seatNum = `${row}${letters[cIdx]}`;
      const r = (seed + row * 17 + cIdx * 31) % 100;
      let status: Seat["status"] = "available";
      if (r < 32) status = "taken";
      else if (r < 38) status = "reserved";

      seats.push({
        id: `${trip.id}_${seatNum}`,
        number: seatNum,
        row,
        col,
        status,
        isWindow: cIdx === 0 || cIdx === cols.length - 1,
      });
    });
  }

  return seats;
}

export function getExploreFromCity(fromCityId: string): ExploreDestination[] {
  return CITIES.filter((c) => c.id !== fromCityId).map((city) => {
    const metrics = getRouteMetrics(fromCityId, city.id);
    return {
      cityId: city.id,
      cityName: city.name,
      region: city.region,
      lowestPriceXAF: metrics.price,
      durationMinutes: metrics.duration,
      operatorsCount: 3 + (hashString(city.id) % 4),
    };
  });
}

export function getInitialDemoBookings(): Booking[] {
  const tomorrow = addDaysISO(getTodayISO(), 1);
  const sampleTrip = generateTripsForRoute("douala", "yaounde", tomorrow)[0];
  return [
    {
      code: "BAY-8K4M2P",
      trip: sampleTrip,
      seats: ["3A", "3B"],
      passenger: {
        fullName: "Jean-Paul Kamga",
        phone: "+237 677 123 456",
        email: "jp.kamga@example.cm",
      },
      paymentMethod: "mtn_momo",
      totalPaidXAF: sampleTrip.priceXAF * 2,
      status: "confirmed",
      createdAt: new Date().toISOString(),
    },
  ];
}
