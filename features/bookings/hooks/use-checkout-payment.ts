"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  cancelOnlineBooking,
  createOnlineBooking,
  lookupOnlineBooking,
} from "@/features/bookings/api/bookings.service";
import {
  resolvePaymentProgressPhase,
  type PaymentProgressPhase,
} from "@/features/bookings/components/payment-progress";
import { useBookingStatusPoll } from "@/features/bookings/hooks/use-booking-status-poll";
import { bookingPayment } from "@/features/bookings/lib/booking-response";
import { toAccountBookingItem } from "@/features/bookings/lib/checkout-payload";
import type {
  AccountBookingItem,
  CreateOnlineBookingInput,
  CreateOnlineBookingResponse,
} from "@/lib/types";
import { useAuthStore } from "@/store/auth";
import { useBookingStore } from "@/store/booking";

function initialPhase(
  response: CreateOnlineBookingResponse,
  reserveMode: boolean
): PaymentProgressPhase {
  const status = response.payment?.status;
  if (status === "pending") return "awaiting";
  if (reserveMode) return response.booking.reservationActive ? "complete" : "awaiting";
  if (response.booking.status === "confirmed") return "complete";
  if (status === "paid") return "paid";
  return "awaiting";
}

/** Creates the booking and follows its payment until it settles. */
export function useCheckoutPayment(reserveMode: boolean) {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [, startTicketTransition] = useTransition();
  const authUserId = useAuthStore((s) => s.user?.id);
  const tripId = useBookingStore((s) => s.selectedTrip?.id);
  const latestResponse = useBookingStore((s) => s.latestBookingResponse);
  const setLatestBookingResponse = useBookingStore(
    (s) => s.setLatestBookingResponse
  );

  const submittingRef = useRef(false);
  const navigateAfterSuccessRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [phase, setPhase] = useState<PaymentProgressPhase>("idle");
  const [failureReason, setFailureReason] = useState<string | null>(null);
  const [paymentPhone, setPaymentPhone] = useState<string | null>(null);

  const defaultFailure = (isReservation: boolean) =>
    isReservation
      ? t("progressReserveFailedDetail")
      : t("progressBookingFailedDetail");

  const fail = (reason: string) => {
    setPhase("failed");
    setFailureReason(reason);
  };

  const lookupContact =
    latestResponse?.booking?.customer?.phone ||
    latestResponse?.booking?.customer?.email ||
    paymentPhone ||
    undefined;

  const polledBooking = useBookingStatusPoll({
    scope: "checkout-payment-status",
    enabled: phase === "awaiting" || phase === "paid",
    contact: lookupContact,
  });

  const [phaseSyncedFrom, setPhaseSyncedFrom] = useState<{
    polledBooking: typeof polledBooking;
    latestResponse: typeof latestResponse;
    reserveMode: boolean;
    t: typeof t;
  } | null>(null);
  if (
    phaseSyncedFrom === null ||
    phaseSyncedFrom.polledBooking !== polledBooking ||
    phaseSyncedFrom.latestResponse !== latestResponse ||
    phaseSyncedFrom.reserveMode !== reserveMode ||
    phaseSyncedFrom.t !== t
  ) {
    setPhaseSyncedFrom({ polledBooking, latestResponse, reserveMode, t });
    if (polledBooking && latestResponse?.booking) {
      const polledPayment = bookingPayment(
        polledBooking,
        latestResponse.payment?.providerReference
      );
      const polledKind = polledBooking.kind ?? latestResponse.booking.kind;
      const isPolledReservation = polledKind
        ? polledKind === "reservation"
        : reserveMode;
      const nextPhase = resolvePaymentProgressPhase({
        bookingStatus: polledBooking.status,
        paymentStatus: polledPayment?.status ?? latestResponse.payment?.status,
        reservationActive: Boolean(polledBooking.reservationActive),
        reserveMode: isPolledReservation,
      });

      if (nextPhase === "failed") {
        fail(polledPayment?.failureReason || defaultFailure(isPolledReservation));
      } else if (nextPhase === "complete" || nextPhase === "paid") {
        setPhase(nextPhase);
      }
    }
  }

  const reservationActive = Boolean(latestResponse?.booking?.reservationActive);
  const goToSuccessDestination = useCallback(() => {
    if (!tripId) return;
    startTicketTransition(() => {
      router.push(
        reserveMode && reservationActive
          ? `/${locale}/account`
          : `/${locale}/booking/${tripId}/ticket`
      );
    });
  }, [tripId, reservationActive, reserveMode, locale, router, startTicketTransition]);

  useEffect(() => {
    if (phase !== "complete") {
      navigateAfterSuccessRef.current = false;
      return;
    }
    if (navigateAfterSuccessRef.current) return;
    navigateAfterSuccessRef.current = true;
    const timer = window.setTimeout(goToSuccessDestination, 1200);
    return () => window.clearTimeout(timer);
  }, [phase, goToSuccessDestination]);

  const submit = async (buildInput: () => CreateOnlineBookingInput) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setFailureReason(null);
    setPhase("creating");
    try {
      const input = buildInput();
      setPaymentPhone(input.payment?.phoneNumber ?? null);
      setPhase("initializing");
      const response = await createOnlineBooking(input);

      if (
        !response.payment &&
        !response.checkoutUrl &&
        !(reserveMode && response.booking.reservationActive)
      ) {
        fail(response.instructions || t("paymentNotStarted"));
        return;
      }

      setLatestBookingResponse(response);
      if (authUserId) {
        const accountBooking = toAccountBookingItem(response.booking, reserveMode);
        queryClient.setQueryData<AccountBookingItem[]>(
          ["account-bookings", authUserId],
          (prev) => [
            accountBooking,
            ...(prev ?? []).filter((b) => b.id !== accountBooking.id),
          ]
        );
      }
      if (response.checkoutUrl) {
        setPhase("awaiting");
        window.location.assign(response.checkoutUrl);
        return;
      }

      if (response.payment?.status === "failed") {
        fail(
          response.payment.failureReason ||
            response.instructions ||
            defaultFailure(reserveMode)
        );
        return;
      }
      setPhase(initialPhase(response, reserveMode));
    } catch (err) {
      fail(err instanceof Error ? err.message : t("paymentNotCompleted"));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const dismiss = useCallback(() => {
    setPhase("idle");
    setFailureReason(null);
  }, []);

  /** Cancels the unpaid booking so its seats can be booked again right away. */
  const changePayment = async () => {
    const pending = latestResponse?.booking;
    if (!pending || !lookupContact) return;
    try {
      const current = await lookupOnlineBooking(pending.reference, lookupContact);
      const paid =
        current?.status === "confirmed" ||
        current?.reservationActive ||
        current?.payments?.some((p) => p.status === "paid");
      if (paid) {
        toast.success(t("changeNumberPaid"));
        return;
      }
      if (current?.status === "pending") {
        await cancelOnlineBooking(pending.reference, {
          contact: lookupContact,
          reason: "Passenger changed the payment method before paying",
        });
      }
      dismiss();
      toast.message(t("changeNumberDone"));
    } catch {
      toast.error(t("changeNumberFailed"));
    }
  };

  return {
    submitting,
    phase,
    failureReason,
    paymentPhone,
    expiresAt:
      latestResponse?.booking?.paymentWindowExpiresAt ??
      latestResponse?.booking?.expiresAt,
    submit,
    dismiss,
    changePayment,
  };
}
