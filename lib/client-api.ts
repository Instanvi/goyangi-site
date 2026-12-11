import axios from "axios";

export const CORE_URL =
  process.env.NEXT_PUBLIC_CORE_URL || "http://localhost:3000";

export const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

/** Better Auth endpoints (/api/auth/*) */
export const authApi = axios.create({
  baseURL: `${CORE_URL}/api/auth`,
  withCredentials: true,
  timeout: 8000,
  headers: { "Content-Type": "application/json" },
});

/** Core REST API endpoints (/api/v1/*) */
export const coreApi = axios.create({
  baseURL: `${CORE_URL}/api/v1`,
  withCredentials: true,
  timeout: 8000,
  headers: { "Content-Type": "application/json" },
});
