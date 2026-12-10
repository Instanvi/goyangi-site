import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines class names with tailwind-merge for proper Tailwind CSS class merging
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format currency in Central African CFA Franc (XAF)
 */
export function formatXAF(amount: number, locale: string = "en"): string {
  const intlLocale = locale === "fr" ? "fr-CM" : "en-CM";
  try {
    return new Intl.NumberFormat(intlLocale, {
      style: "currency",
      currency: "XAF",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `XAF ${Math.round(amount).toLocaleString("en-US")}`;
  }
}

/**
 * Backward-compatible alias for formatXAF
 */
export function formatCurrency(amount: number, locale: string = "en"): string {
  return formatXAF(amount, locale);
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
      ? new Date(date.includes("T") ? date : `${date}T12:00:00`)
      : date;
  const intlLocale = locale === "fr" ? "fr-CM" : "en-CM";
  return new Intl.DateTimeFormat(intlLocale, options).format(dateObj);
}

/**
 * Format time based on locale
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
  }).format(dateObj);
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
 * Validate Cameroon phone number (+237 6XX XXX XXX)
 */
export function isValidCameroonPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-\(\)]/g, "");
  return /^(\+237|237)?6[256789]\d{7}$/.test(cleaned);
}

/**
 * Format Cameroon phone number
 */
export function formatCameroonPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("237") ? digits.slice(3) : digits;
  if (local.length === 9) {
    return `+237 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
  }
  return phone;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function debounce<T extends (...args: never[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function generateBookingCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "BAY-";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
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
