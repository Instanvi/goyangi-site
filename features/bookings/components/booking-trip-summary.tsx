"use client";

import { useLocale, useTranslations } from "next-intl";
import { ChosenStops } from "@/components/seat-map/ChosenStops";
import type { OnlineTrip } from "@/lib/types";
import { fareBeforeRules } from "@/features/bookings/lib/fare";
import { useRuleLabel } from "@/features/pricing/hooks/use-rule-label";
import type { PricingAppliedRule } from "@/features/pricing/types";
import { formatDate, formatTime, formatXAF } from "@/lib/utils";

interface BookingTripSummaryProps {
  trip: OnlineTrip;
  seats: string[];
  subtotalMinor: number;
  /** @deprecated Prefer bookingFeeMinor; kept for callers mid-migration. */
  serviceFeeMinor?: number;
  /** Payable total for book path, or fare-due-later amount in reserve mode. */
  totalMinor: number;
  discountMinor?: number;
  promoCode?: string | null;
  appliedRules?: PricingAppliedRule[];
  /** Shown only in reserve mode. */
  reservationFeeMinor?: number;
  /** True when the 20% default deposit is used instead of a flat org fee. */
  reservationFeeIsDefaultPercent?: boolean;
  /** Booking fee portion (shown only when > 0 and not reserving). */
  bookingFeeMinor?: number;
  /** When true, highlight reservation fee as due now; fare paid later. */
  reserveMode?: boolean;
  cta?: React.ReactNode;
}

export function BookingTripSummary({
  trip,
  seats,
  subtotalMinor,
  serviceFeeMinor = 0,
  totalMinor,
  discountMinor = 0,
  promoCode,
  appliedRules = [],
  reservationFeeMinor = 0,
  reservationFeeIsDefaultPercent = false,
  bookingFeeMinor,
  reserveMode = false,
  cta,
}: BookingTripSummaryProps) {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const ruleLabel = useRuleLabel();
  const resolvedBookingFee = Math.max(
    0,
    bookingFeeMinor ?? (reserveMode ? 0 : serviceFeeMinor)
  );
  const showBookingFee = !reserveMode && resolvedBookingFee > 0;
  const showReservationFee = reserveMode && reservationFeeMinor > 0;

  return (
    <div className="sticky top-24 space-y-5 rounded-md border border-border p-6">
      <h2 className="font-heading text-lg font-medium text-foreground">
        {t("priceBreakdown")}
      </h2>

      <div className="space-y-1.5 text-sm">
        <div className="font-medium text-foreground">
          {trip.originCity} → {trip.destinationCity}
        </div>
        <div className="text-xs text-neutral-600 dark:text-neutral-400">
          {trip.organizationName} · {formatDate(trip.departureAt, locale)} ·{" "}
          {formatTime(trip.departureAt, locale)}
        </div>
        <div className="pt-1 text-sm font-medium text-primary-600 dark:text-primary-400">
          {t("seatsSummary", { count: seats.length, seats: seats.join(", ") })}
        </div>
        <ChosenStops trip={trip} compact />
      </div>

      <div className="space-y-3 border-t border-border pt-5 text-sm">
        <div className="flex justify-between">
          <span className="text-neutral-600 dark:text-neutral-400">
            {t("baseFare", { count: seats.length })}
          </span>
          <span className="tabular-nums font-medium text-foreground">
            {formatXAF(fareBeforeRules(subtotalMinor, appliedRules), locale)}
          </span>
        </div>
        {appliedRules.map((rule, i) => (
          <div
            key={`${rule.dimension}-${rule.label}-${i}`}
            className="flex justify-between text-xs"
          >
            <span className="text-neutral-600 dark:text-neutral-400">
              {ruleLabel(rule)}
            </span>
            <span className="tabular-nums font-medium text-foreground">
              {rule.deltaMinor >= 0 ? "+" : ""}
              {formatXAF(rule.deltaMinor, locale)}
            </span>
          </div>
        ))}
        {showBookingFee ? (
          <div className="flex justify-between">
            <span className="text-neutral-600 dark:text-neutral-400">
              {t("bookingFee")}
            </span>
            <span className="tabular-nums font-medium text-foreground">
              {formatXAF(resolvedBookingFee, locale)}
            </span>
          </div>
        ) : null}
        {showReservationFee ? (
          <div className="flex justify-between">
            <span className="text-neutral-600 dark:text-neutral-400">
              {reservationFeeIsDefaultPercent
                ? t("reservationFeePercent")
                : t("reservationFee")}
            </span>
            <span className="tabular-nums font-medium text-foreground">
              {formatXAF(reservationFeeMinor, locale)}
            </span>
          </div>
        ) : null}
        {discountMinor > 0 && !reserveMode ? (
          <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
            <span>
              {t("promoDiscount")}
              {promoCode ? ` (${promoCode})` : ""}
            </span>
            <span className="tabular-nums font-medium">
              −{formatXAF(discountMinor, locale)}
            </span>
          </div>
        ) : null}
        {reserveMode ? (
          <>
            <div className="flex justify-between border-t border-border pt-4 text-base font-medium">
              <span>{t("dueNowReserve")}</span>
              <span className="tabular-nums text-primary-600 dark:text-primary-400">
                {formatXAF(reservationFeeMinor, locale)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {t("fareDueLater", {
                amount: formatXAF(Math.max(0, totalMinor), locale),
              })}
            </p>
          </>
        ) : (
          <div className="flex justify-between border-t border-border pt-4 text-base font-medium">
            <span>{t("totalToPay")}</span>
            <span className="tabular-nums text-primary-600 dark:text-primary-400">
              {formatXAF(totalMinor, locale)}
            </span>
          </div>
        )}
      </div>

      {cta}
    </div>
  );
}
