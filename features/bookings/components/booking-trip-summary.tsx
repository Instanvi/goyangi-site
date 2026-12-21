"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ChosenStops } from "@/components/seat-map/ChosenStops";
import type { OnlineTrip } from "@/lib/types";
import type { PassengerDraft } from "@/features/bookings/store";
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
  passengers?: PassengerDraft[];
  editPassengersHref?: string;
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
  passengers,
  editPassengersHref,
  reservationFeeMinor = 0,
  reservationFeeIsDefaultPercent = false,
  bookingFeeMinor,
  reserveMode = false,
  cta,
}: BookingTripSummaryProps) {
  const t = useTranslations("checkout");
  const locale = useLocale();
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
          Seats: {seats.join(", ")} ({seats.length}{" "}
          {seats.length === 1 ? "passenger" : "passengers"})
        </div>
        <ChosenStops trip={trip} compact />
      </div>

      {passengers && passengers.length > 0 && (
        <div className="space-y-2 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium text-foreground">Travelers</h3>
            {editPassengersHref ? (
              <Link
                href={editPassengersHref}
                className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
              >
                Edit
              </Link>
            ) : null}
          </div>
          <ul className="space-y-1.5 text-sm">
            {passengers.map((p) => (
              <li
                key={p.seatNumber}
                className="flex items-center justify-between gap-2 text-neutral-700 dark:text-neutral-300"
              >
                <span className="truncate">
                  {p.firstName} {p.lastName}
                </span>
                <span className="shrink-0 tabular-nums text-xs text-muted-foreground">
                  Seat {p.seatNumber}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-3 border-t border-border pt-5 text-sm">
        <div className="flex justify-between">
          <span className="text-neutral-600 dark:text-neutral-400">
            {t("baseFare", { count: seats.length })}
          </span>
          <span className="tabular-nums font-medium text-foreground">
            {formatXAF(subtotalMinor, locale)}
          </span>
        </div>
        {appliedRules.map((rule, i) => (
          <div
            key={`${rule.dimension}-${rule.label}-${i}`}
            className="flex justify-between text-xs"
          >
            <span className="text-neutral-600 dark:text-neutral-400">
              {rule.label}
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
