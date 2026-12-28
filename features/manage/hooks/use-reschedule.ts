"use client";

import { useTranslations } from "next-intl";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { PAYMENT_POLL_MS } from "@/features/bookings/constants";
import {
  abandonReschedule,
  getRescheduleOptions,
  getRescheduleStatus,
  quoteReschedule,
  rescheduleBooking,
  type RescheduleInput,
  type RescheduleQuoteInput,
} from "@/features/manage/api/reschedule.service";
import { bookableDayWindow } from "@/lib/utils";

export function useRescheduleOptions(
  reference: string,
  contact: string,
  ticketId: string | undefined,
  day: string | null
) {
  return useQuery({
    queryKey: ["reschedule-options", reference, contact, ticketId, day],
    queryFn: () =>
      getRescheduleOptions(reference, {
        contact,
        ticketId,
        ...(day ? bookableDayWindow(day) : {}),
      }),
    enabled: Boolean(ticketId),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    retry: false,
  });
}

export function useRescheduleQuote(reference: string, input: RescheduleQuoteInput | null) {
  return useQuery({
    queryKey: ["reschedule-quote", reference, input],
    queryFn: () => quoteReschedule(reference, input!),
    enabled: Boolean(input),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}

export function useReschedule(reference: string) {
  return useMutation({
    mutationFn: (input: RescheduleInput) => rescheduleBooking(reference, input),
  });
}

export function useRescheduleStatus(reference: string, changeId: string | null, contact: string) {
  return useQuery({
    queryKey: ["reschedule-status", reference, changeId, contact],
    queryFn: () => getRescheduleStatus(reference, changeId!, contact),
    enabled: Boolean(changeId),
    refetchInterval: (query) =>
      !query.state.data || query.state.data.change.status === "pending_payment"
        ? PAYMENT_POLL_MS
        : false,
    gcTime: 0,
  });
}

export function useAbandonReschedule(reference: string, contact: string) {
  return useMutation({
    mutationFn: (changeId: string) => abandonReschedule(reference, changeId, contact),
  });
}

export function useChangeBlockLabel() {
  const t = useTranslations("changeTrip.blocked");
  return (reason: string | null | undefined, fallback?: string | null) =>
    reason && t.has(reason) ? t(reason) : (fallback ?? t("default"));
}
