import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  isValidPhoneNumber,
  parsePhoneNumberFromString,
} from "libphonenumber-js";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format minor units in Central African CFA Franc (XAF)
 */
export function formatXAF(amountMinor: number, locale: string = "en"): string {
  const intlLocale = locale === "fr" ? "fr-CM" : "en-CM";
  try {
    return new Intl.NumberFormat(intlLocale, {
    style: "currency",
      currency: "XAF",
      maximumFractionDigits: 0,
    }).format(amountMinor);
  } catch {
    return `XAF ${Math.round(amountMinor).toLocaleString("en-US")}`;
  }
}

export function formatCurrency(amountMinor: number, locale: string = "en"): string {
  return formatXAF(amountMinor, locale);
}

/** Every trip runs on Cameroon time, wherever the visitor's device is. */
const TRAVEL_TIME_ZONE = "Africa/Douala";

function travelDay(at: Date | string | number): string {
  return new Date(at).toLocaleDateString("en-CA", {
    timeZone: TRAVEL_TIME_ZONE,
  });
}

/**
 * Format date based on locale
 */
export function formatDate(
  date: Date | string,
  locale: string = "en",
  options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric",
  }
): string {
  const dateObj =
    typeof date === "string"
      ? new Date(date.includes("T") ? date : `${date}T12:00:00Z`)
      : date;
  const intlLocale = locale === "fr" ? "fr-CM" : "en-CM";
  return new Intl.DateTimeFormat(intlLocale, {
    timeZone: TRAVEL_TIME_ZONE,
    ...options,
  }).format(dateObj);
}

/**
 * Extract 24-hour HH:mm from an ISO 8601 timestamp or pass through HH:mm
 */
export function formatTime(date: Date | string, locale: string = "en"): string {
  if (typeof date === "string" && /^\d{2}:\d{2}$/.test(date)) {
    return date;
  }
  const dateObj = typeof date === "string" ? new Date(date) : date;
  const intlLocale = locale === "fr" ? "fr-CM" : "en-CM";
  return new Intl.DateTimeFormat(intlLocale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: TRAVEL_TIME_ZONE,
  }).format(dateObj);
}

/**
 * Travel day (YYYY-MM-DD, Cameroon time) of an ISO timestamp
 */
export function toISODateString(isoTimestamp: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoTimestamp)) return isoTimestamp;
  return travelDay(isoTimestamp);
}

/**
 * Format travel duration in human-readable format
 */
export function formatDuration(minutes: number, locale: string = "en"): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (locale === "fr") {
    if (hours === 0) return `${mins} min`;
    if (mins === 0) return `${hours} h`;
    return `${hours} h ${mins} min`;
  }
  
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/**
 * Validate any international phone number using libphonenumber-js
 */
export function isValidPhone(phone: string): boolean {
  if (!phone) return false;
  const trimmed = phone.trim();
  if (!trimmed) return false;
  try {
    return isValidPhoneNumber(trimmed, "CM");
  } catch {
    return false;
  }
}

/**
 * Validate Cameroon mobile phone number (+237 6XX XXX XXX) for MoMo / Orange Money
 */
export function isValidCameroonPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-\(\)]/g, "");
  return /^(\+237|237)?6[256789]\d{7}$/.test(cleaned);
}

export function normalizePhone(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return "";
  try {
    const parsed = parsePhoneNumberFromString(trimmed, "CM");
    if (parsed) return parsed.number;
  } catch {
    // fallback below
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.startsWith("237") && digits.length === 12) return `+${digits}`;
  if (digits.length === 9 && digits.startsWith("6")) return `+237${digits}`;
  return trimmed;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Phone accounts get a placeholder address (`…@phone.goyanki.local`): never show or use it. */
export function realEmail(email?: string | null): string {
  const value = email?.trim() ?? "";
  return value.toLowerCase().endsWith(".local") ? "" : value;
}

/** Phone or email as the API stores it. */
export function normalizeContact(value: string): string {
  const trimmed = value.trim();
  return trimmed.includes("@") ? trimmed : normalizePhone(trimmed);
}

/**
 * Generate backend-matching booking reference: BK-XXXXXX
 */
export function generateBookingReference(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "BK-";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Generate backend-matching ticket slug / QR: TKT-XXXXXXXX-X
 */
export function generateTicketQrCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
  let body = "";
  for (let i = 0; i < 9; i++) {
    body += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TKT-${body.slice(0, 8)}-${body.slice(8)}`;
}

/**
 * Generate client idempotency key per checkout attempt
 */
export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `idem-${crypto.randomUUID()}`;
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getTodayISO(): string {
  return travelDay(Date.now());
}

const SYNTHETIC_STOP_ID = /^stop-\d+$/;

/** Real route-stop ids only. Placeholder ids like "stop-0" are not valid on the booking API. */
export function routeStopId(id?: string | null): string | undefined {
  if (!id || SYNTHETIC_STOP_ID.test(id)) return undefined;
  return id;
}

/** True when the departure time has passed or cannot be parsed. */
export function hasDeparted(departureAt: string, now = Date.now()): boolean {
  const departure = new Date(departureAt).getTime();
  return Number.isNaN(departure) || departure <= now;
}

/** Travel-day window for trip search. Today starts at now, so departed buses are excluded. */
export function bookableDayWindow(dayISO: string): { dateFrom: string; dateTo: string } {
  const dayStart = new Date(`${dayISO}T00:00:00+01:00`).getTime();
  const dayEnd = dayStart + 24 * 60 * 60 * 1000 - 1;
  const now = Date.now();
  const from = now > dayStart && now <= dayEnd ? now : dayStart;
  return {
    dateFrom: new Date(from).toISOString(),
    dateTo: new Date(dayEnd).toISOString(),
  };
}

export function addDaysISO(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
