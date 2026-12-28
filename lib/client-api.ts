import axios, { type InternalAxiosRequestConfig } from "axios";
import { getAuthToken } from "@/lib/auth-token";

export const CORE_URL = (
  process.env.NEXT_PUBLIC_CORE_URL || "https://fvmfgmzh-3000.use2.devtunnels.ms"
).replace(/\/+$/, "");

export const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

/**
 * Public site origin Google OAuth returns to after sign-in.
 * Change this when deploying (no trailing slash).
 */
export const GOOGLE_CALLBACK_URL = (
  process.env.NEXT_PUBLIC_GOOGLE_CALLBACK_URL || "http://localhost:3000"
).replace(/\/+$/, "");

/** Better Auth endpoints (/api/auth/*) */
export const authApi = axios.create({
  baseURL: `${CORE_URL}/api/auth`,
  withCredentials: true,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

/**
 * Booking writes and the seat map can outlast the default client timeout
 * when the database is slow. A shorter cutoff reports a finished reservation
 * as a connection failure.
 */
export const BOOKING_TIMEOUT_MS = 90_000;

/** Core REST API endpoints (/api/v1/*) */
export const coreApi = axios.create({
  baseURL: `${CORE_URL}/api/v1`,
  withCredentials: true,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

function attachSessionToken(config: InternalAxiosRequestConfig) {
  const token = getAuthToken();
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
}

authApi.interceptors.request.use(attachSessionToken);
coreApi.interceptors.request.use(attachSessionToken);

/**
 * Extracts a clean human-readable message from standard Core API error envelopes
 * ({ success: false, statusCode, error, message: string | string[] }).
 * Server failures (5xx) and network errors fall back to `fallback`: their text is
 * meant for logs, not passengers.
 */
export function extractApiErrorMessage(
  error: unknown,
  fallback = "Request failed. Please try again."
): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return "We couldn't reach Goyanki. Check your connection and try again.";
    }
    if (error.response.status >= 500) {
      return /try again/i.test(fallback) ? fallback : `${fallback} Please try again.`;
    }
    const data = error.response?.data as
      | { message?: string | string[]; error?: string }
      | undefined;
    if (Array.isArray(data?.message) && data.message.length > 0) {
      return data.message.join(". ");
    }
    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }
    if (typeof data?.error === "string" && data.error.trim()) {
      return data.error;
    }
    return fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
