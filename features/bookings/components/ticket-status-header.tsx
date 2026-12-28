"use client";

import { useTranslations } from "next-intl";
import { CheckCircle, ClockCountdown } from "@phosphor-icons/react";
import { CountdownPill } from "@/components/checkout/CountdownPill";
import type { OnlineBookingDetail } from "@/lib/types";

type TicketStatusHeaderProps = {
  booking: OnlineBookingDetail;
  isAwaiting: boolean;
  isFeeUnpaid: boolean;
  paymentWindowIso: string | null;
};

export function TicketStatusHeader({
  booking,
  isAwaiting,
  isFeeUnpaid,
  paymentWindowIso,
}: TicketStatusHeaderProps) {
  const t = useTranslations("ticket");
  const confirmed = booking.status === "confirmed";

  const title = confirmed
    ? t("successTitle")
    : isAwaiting
      ? t("awaitingPaymentTitle")
      : isFeeUnpaid
        ? t("holdFeeUnpaidTitle")
        : t("holdTitle");
  const subtitle = confirmed
    ? t("successSubtitle")
    : isAwaiting
      ? t("awaitingPaymentSubtitle")
      : isFeeUnpaid
        ? t("holdFeeUnpaidSubtitle")
        : t("holdSubtitle");

  return (
    <div className="mb-5 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
        {booking.status === "pending" ? (
          <ClockCountdown size={34} weight="fill" />
        ) : (
          <CheckCircle size={34} weight="fill" />
        )}
      </div>
      <h1 className="mt-3 font-heading text-2xl font-medium text-foreground sm:text-3xl">
        {title}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      {isAwaiting && paymentWindowIso ? (
        <div className="mt-2">
          <CountdownPill
            expiresAt={paymentWindowIso}
            label={(time) => t("paymentWindowEnds", { time })}
            expiredLabel={t("paymentWindowExpired")}
            className="rounded-full px-3 py-1 text-xs"
          />
        </div>
      ) : null}
    </div>
  );
}
