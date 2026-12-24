import axios from "axios";
import { authApi, coreApi, extractApiErrorMessage } from "@/lib/client-api";
import type {
  AccountBookingItem,
  AccountPaymentItem,
  AccountPromoItem,
  AccountTicketItem,
  AccountUser,
  ApiSuccessResponse,
} from "@/lib/types";
import { normalizePhone } from "@/lib/utils";

// -----------------------------------------------------------------------------
// 1. Google OAuth: POST /api/auth/sign-in/social (Live Core API only)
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
    throw new Error(
      extractApiErrorMessage(error, "Google sign in could not be started.")
    );
  }
}

// -----------------------------------------------------------------------------
// 2. Phone OTP: POST /api/auth/phone-number/send-otp & /verify (Live only)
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
    throw new Error(
      extractApiErrorMessage(error, "Could not send verification code.")
    );
  }
}

export async function verifyPhoneOtp(
  phoneNumber: string,
  code: string
): Promise<{ user: AccountUser; token: string; isOfflineDemo: boolean }> {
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

    if (!data.token) {
      throw new Error("Sign-in did not return a session token.");
    }

    return {
      token: data.token,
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
    throw new Error(
      extractApiErrorMessage(error, "Invalid or expired verification code.")
    );
  }
}

// -----------------------------------------------------------------------------
// 3. Sign Out: POST /api/auth/sign-out
// -----------------------------------------------------------------------------

export async function signOutAccount(): Promise<void> {
  try {
    await authApi.post("/sign-out");
  } catch {
    // Ignore 401/session already expired on sign-out
  }
}

// -----------------------------------------------------------------------------
// 4. Client Account Endpoints: /api/v1/account/* (Live Core API only)
// -----------------------------------------------------------------------------

export async function getAccountProfile(): Promise<{
  user: AccountUser | null;
  /** The server no longer knows this session. */
  signedOut?: boolean;
  isOfflineDemo: boolean;
}> {
  try {
    const { data } =
      await coreApi.get<ApiSuccessResponse<AccountUser>>("/account/me");
    return { user: data.data ?? null, isOfflineDemo: false };
  } catch (error) {
    return {
      user: null,
      isOfflineDemo: false,
      signedOut: axios.isAxiosError(error) && error.response?.status === 401,
    };
  }
}

export async function updateAccountProfile(
  name: string
): Promise<{ user: AccountUser; isOfflineDemo: boolean }> {
  try {
    const { data } = await coreApi.patch<ApiSuccessResponse<AccountUser>>(
      "/account/me",
      { name: name.trim() }
    );
    return { user: data.data, isOfflineDemo: false };
  } catch (error) {
    throw new Error(
      extractApiErrorMessage(error, "Could not update your profile.")
    );
  }
}

export async function getAccountBookings(): Promise<AccountBookingItem[]> {
  const { data } =
    await coreApi.get<ApiSuccessResponse<AccountBookingItem[]>>(
      "/account/bookings"
    );
  return data.data ?? [];
}

export async function getAccountTickets(): Promise<AccountTicketItem[]> {
  const { data } =
    await coreApi.get<ApiSuccessResponse<AccountTicketItem[]>>(
      "/account/tickets"
    );
  return data.data ?? [];
}

export interface AccountReservationItem {
  bookingId: string;
  reference: string;
  status: string;
  reservationActive: boolean;
  expiresAt: string;
  secondsRemaining: number;
  routeName: string | null;
  departureAt: string | null;
  seatNumbers: string[];
  currency: string;
  reservationFeeMinor: number;
  bookingFeeMinor: number;
  amountDueToBookMinor: number;
  canBook: boolean;
}

export async function getAccountReservations(): Promise<
  AccountReservationItem[]
> {
  const { data } = await coreApi.get<
    ApiSuccessResponse<AccountReservationItem[]>
  >("/account/reservations");
  return data.data ?? [];
}

export async function getAccountPayments(): Promise<AccountPaymentItem[]> {
  const { data } =
    await coreApi.get<ApiSuccessResponse<AccountPaymentItem[]>>(
      "/account/payments"
    );
  return data.data ?? [];
}

export async function getAccountPromocodes(): Promise<AccountPromoItem[]> {
  const { data } =
    await coreApi.get<ApiSuccessResponse<AccountPromoItem[]>>(
      "/account/promocodes"
    );
  return data.data ?? [];
}
