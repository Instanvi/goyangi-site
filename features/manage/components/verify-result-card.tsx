"use client";

import { useLocale, useTranslations } from "next-intl";
import { CheckCircle, WarningCircle } from "@phosphor-icons/react";
import { BookingKindBadge } from "@/features/bookings/components/booking-kind-badge";
import type { OnlineBookingVerifyResult } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/utils";

interface VerifyResultCardProps {
  result: OnlineBookingVerifyResult;
}

export function VerifyResultCard({ result }: VerifyResultCardProps) {
  const t = useTranslations("manage");
  const locale = useLocale();

  return (
    <div className="mt-6 flex items-start gap-3 border-t border-border pt-6">
      {result.valid ? (
        <CheckCircle
          size={28}
          weight="fill"
          className="shrink-0 text-emerald-600"
        />
      ) : (
        <WarningCircle
          size={28}
          weight="fill"
          className="shrink-0 text-amber-600"
        />
      )}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-base font-medium text-foreground">
            {result.valid
              ? result.kind === "reservation"
                ? t("verifyReservationOk")
                : t("verifyConfirmedOk")
              : t("verifyInvalid")}
          </p>
          {result.bookingKind ? (
            <BookingKindBadge
              kind={result.bookingKind}
              label={
                result.bookingKind === "reservation"
                  ? t("verifyKindLabelReservation")
                  : t("verifyKindLabelBooking")
              }
            />
          ) : null}
        </div>
        {result.reason ? (
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            {t(`verifyReason_${result.reason}`)}
          </p>
        ) : null}
        {result.reference ? (
          <p className="mt-2 tabular-nums text-sm font-medium text-foreground">
            {result.reference}
          </p>
        ) : null}
        {result.tripSummary ? (
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            {result.tripSummary.origin}
            {result.tripSummary.destination
              ? ` → ${result.tripSummary.destination}`
              : ""}
            {" · "}
            {formatDate(result.tripSummary.departureAt, locale)}{" "}
            {formatTime(result.tripSummary.departureAt, locale)}
          </p>
        ) : null}
        {result.seats.length > 0 ? (
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            {t("verifySeats", {
              seats: result.seats.join(", "),
            })}
          </p>
        ) : null}
        {result.expiresAt && result.kind === "reservation" ? (
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
            {t("verifyExpires", {
              time: `${formatDate(result.expiresAt, locale)} ${formatTime(result.expiresAt, locale)}`,
            })}
          </p>
        ) : null}
        {result.paymentWindowExpiresAt &&
        result.reason === "awaiting_payment" ? (
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
            {t("verifyPaymentWindow", {
              time: `${formatDate(result.paymentWindowExpiresAt, locale)} ${formatTime(result.paymentWindowExpiresAt, locale)}`,
            })}
          </p>
        ) : null}
      </div>
    </div>
  );
}
