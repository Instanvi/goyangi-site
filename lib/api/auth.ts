import axios from "axios";
import { authApi, CORE_URL, coreApi } from "@/lib/client-api";
import type {
  AccountBookingItem,
  AccountPaymentItem,
  AccountTicketItem,
  AccountUser,
  ApiSuccessResponse,
} from "@/lib/types";
import { normalizePhone } from "@/lib/utils";

function isNetworkError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  if (
    !error.response ||
    error.code === "ERR_NETWORK" ||
    error.code === "ECONNREFUSED" ||
    error.code === "ECONNABORTED"
  ) {
    return true;
  }
  // If NEXT_PUBLIC_CORE_URL points to the Next.js frontend's own origin (port collision),
  // Next.js responds with 404 for /api/auth/* and /api/v1/* — fall back gracefully to demo mode.
  if (
    error.response.status === 404 &&
    typeof window !== "undefined" &&
    CORE_URL.replace(/\/$/, "") === window.location.origin
  ) {
    return true;
  }
  return false;
}

const DEMO_USER: AccountUser = {
  id: "demo-user-01",
  name: "Alex Morgan",
  email: "alex@example.com",
  emailVerified: true,
  phoneNumber: "+237670000000",
  phoneNumberVerified: true,
  image: null,
  createdAt: "2026-12-01T10:00:00.000Z",
};

const DEMO_BOOKINGS: AccountBookingItem[] = [
  {
    id: "booking-demo-01",
    reference: "BK-8F3K2A",
    status: "confirmed",
    channel: "online",
    totalMinor: 10600,
    currency: "XAF",
    createdAt: "2026-12-10T10:05:00.000Z",
  },
  {
    id: "booking-demo-02",
    reference: "BK-4D9N1X",
    status: "pending",
    channel: "online",
    totalMinor: 5300,
    currency: "XAF",
    createdAt: "2026-12-11T08:30:00.000Z",
  },
];

const DEMO_TICKETS: AccountTicketItem[] = [
  {
    id: "ticket-demo-01",
    bookingId: "booking-demo-01",
    seatNumber: "2A",
    fareMinor: 5000,
    qrCode: "TKT-A1B2C3D4E5",
    status: "valid",
    departureAt: "2026-12-12T07:00:00.000Z",
    routeCode: "DLA-YAO",
    routeName: "Douala to Yaounde",
  },
  {
    id: "ticket-demo-02",
    bookingId: "booking-demo-01",
    seatNumber: "2B",
    fareMinor: 5000,
    qrCode: "TKT-F6G7H8J9K0",
    status: "valid",
    departureAt: "2026-12-12T07:00:00.000Z",
    routeCode: "DLA-YAO",
    routeName: "Douala to Yaounde",
  },
];

const DEMO_PAYMENTS: AccountPaymentItem[] = [
  {
    id: "payment-demo-01",
    bookingId: "booking-demo-01",
    method: "mobile_money",
    status: "paid",
    amountMinor: 10600,
    currency: "XAF",
    paidAt: "2026-12-10T10:06:00.000Z",
    createdAt: "2026-12-10T10:05:30.000Z",
  },
  {
    id: "payment-demo-02",
    bookingId: "booking-demo-02",
    method: "card",
    status: "pending",
    amountMinor: 5300,
    currency: "XAF",
    paidAt: null,
    createdAt: "2026-12-11T08:31:00.000Z",
  },
];

// -----------------------------------------------------------------------------
// 1. Google OAuth: POST /api/auth/sign-in/social (No fallback — live Core only)
// -----------------------------------------------------------------------------

export async function signInWithGoogle(callbackURL: string): Promise<void> {
  try {
    const { data } = await authApi.post<{ url: string; redirect: boolean }>(
      "/sign-in/social",
      {
        provider: "google",
        callbackURL,
      }
    );
    if (data?.url && typeof window !== "undefined") {
      window.location.href = data.url;
      return;
    }
    throw new Error("Core API did not return a Google OAuth redirect URL.");
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (
        error.response?.status === 404 &&
        typeof window !== "undefined" &&
        CORE_URL.replace(/\/$/, "") === window.location.origin
      ) {
        throw new Error(
          `Port collision: NEXT_PUBLIC_CORE_URL (${CORE_URL}) is pointing to this Next.js app instead of the Core backend.`
        );
      }
      const serverMsg =
        (error.response?.data as { message?: string } | undefined)?.message;
      throw new Error(
        serverMsg ||
          `Google OAuth request failed (${error.response?.status ?? error.code ?? "network error"}).`
      );
    }
    throw error;
  }
}

// -----------------------------------------------------------------------------
// 2. Phone OTP: POST /api/auth/phone-number/send-otp & /verify
// -----------------------------------------------------------------------------

export async function sendPhoneOtp(
  phoneNumber: string
): Promise<{ message: string; isOfflineDemo: boolean }> {
  const normalized = normalizePhone(phoneNumber);
  try {
    const { data } = await authApi.post<{ message: string }>(
      "/phone-number/send-otp",
      { phoneNumber: normalized }
    );
    return {
      message: data?.message || "Code sent",
      isOfflineDemo: false,
    };
  } catch (error) {
    if (isNetworkError(error)) {
      return {
        message: "Demo mode: enter any 6-digit code (e.g. 123456)",
        isOfflineDemo: true,
      };
    }
    throw error;
  }
}

export async function verifyPhoneOtp(
  phoneNumber: string,
  code: string
): Promise<{ user: AccountUser; isOfflineDemo: boolean }> {
  const normalized = normalizePhone(phoneNumber);
  try {
    const { data } = await authApi.post<{
      status: boolean;
      token: string;
      user: {
        id: string;
        name: string;
        email: string;
        phoneNumber: string;
        phoneNumberVerified: boolean;
      };
    }>("/phone-number/verify", {
      phoneNumber: normalized,
      code: code.trim(),
    });

    return {
      user: {
        id: data.user.id,
        name: data.user.name || normalized,
        email: data.user.email,
        emailVerified: false,
        phoneNumber: data.user.phoneNumber || normalized,
        phoneNumberVerified: data.user.phoneNumberVerified ?? true,
        image: null,
        createdAt: new Date().toISOString(),
      },
      isOfflineDemo: false,
    };
  } catch (error) {
    if (isNetworkError(error)) {
      return {
        user: {
          ...DEMO_USER,
          name: DEMO_USER.name,
          phoneNumber: normalized,
          phoneNumberVerified: true,
        },
        isOfflineDemo: true,
      };
    }
    throw error;
  }
}

// -----------------------------------------------------------------------------
// 3. Sign Out: POST /api/auth/sign-out
// -----------------------------------------------------------------------------

export async function signOutAccount(): Promise<void> {
  try {
    await authApi.post("/sign-out");
  } catch (error) {
    if (!isNetworkError(error)) {
      // Ignore 401/session already expired on sign-out
    }
  }
}

// -----------------------------------------------------------------------------
// 4. Client Account Endpoints: /api/v1/account/*
// -----------------------------------------------------------------------------

export async function getAccountProfile(): Promise<{
  user: AccountUser | null;
  isOfflineDemo: boolean;
}> {
  try {
    const { data } =
      await coreApi.get<ApiSuccessResponse<AccountUser>>("/account/me");
    return { user: data.data, isOfflineDemo: false };
  } catch (error) {
    if (isNetworkError(error)) {
      return { user: null, isOfflineDemo: true };
    }
    return { user: null, isOfflineDemo: false };
  }
}

export async function updateAccountProfile(
  name: string,
  fallbackUser?: AccountUser | null
): Promise<{ user: AccountUser; isOfflineDemo: boolean }> {
  try {
    const { data } = await coreApi.patch<ApiSuccessResponse<AccountUser>>(
      "/account/me",
      { name: name.trim() }
    );
    return { user: data.data, isOfflineDemo: false };
  } catch (error) {
    if (isNetworkError(error)) {
      return {
        user: {
          ...(fallbackUser ?? DEMO_USER),
          name: name.trim(),
        },
        isOfflineDemo: true,
      };
    }
    throw error;
  }
}

export async function getAccountBookings(): Promise<AccountBookingItem[]> {
  try {
    const { data } =
      await coreApi.get<ApiSuccessResponse<AccountBookingItem[]>>(
        "/account/bookings"
      );
    return data.data ?? [];
  } catch (error) {
    if (isNetworkError(error)) return DEMO_BOOKINGS;
    return [];
  }
}

export async function getAccountTickets(): Promise<AccountTicketItem[]> {
  try {
    const { data } =
      await coreApi.get<ApiSuccessResponse<AccountTicketItem[]>>(
        "/account/tickets"
      );
    return data.data ?? [];
  } catch (error) {
    if (isNetworkError(error)) return DEMO_TICKETS;
    return [];
  }
}

export async function getAccountPayments(): Promise<AccountPaymentItem[]> {
  try {
    const { data } =
      await coreApi.get<ApiSuccessResponse<AccountPaymentItem[]>>(
        "/account/payments"
      );
    return data.data ?? [];
  } catch (error) {
    if (isNetworkError(error)) return DEMO_PAYMENTS;
    return [];
  }
}
