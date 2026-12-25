"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, ArrowsCounterClockwise, X } from "@phosphor-icons/react";
import { useBookingStore } from "@/store/booking";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import { useLookupOnlineBooking } from "@/features/bookings/hooks/use-bookings";
import { useLookupItinerary } from "@/features/itineraries/hooks/use-itineraries";
import { cn, formatDate } from "@/lib/utils";

const ENDED_STATUSES = new Set(["cancelled", "expired", "refunded"]);

/** Second half of a round trip: shown once the outbound has been booked. */
export function ReturnTripPrompt({ className }: { className?: string }) {
  const t = useTranslations("returnTrip");
  const locale = useLocale();
  const hydrated = useBookingStoreHydrated();
  const pendingReturn = useBookingStore((s) => s.pendingReturn);
  const setPendingReturn = useBookingStore((s) => s.setPendingReturn);
  const outbound = pendingReturn?.outbound;
  const savedBooking = useBookingStore((s) =>
    outbound?.kind === "booking"
      ? s.savedBookings.find((b) => b.reference === outbound.reference)
      : undefined
  );

  const bookingQuery = useLookupOnlineBooking(
    outbound?.kind === "booking" ? outbound.reference : null,
    outbound?.contact ?? undefined,
    { enabled: hydrated }
  );
  const itineraryQuery = useLookupItinerary(
    outbound?.kind === "itinerary" ? outbound.reference : null,
    outbound?.contact ?? undefined,
    { enabled: hydrated }
  );

  // A cancellation saved on this device wins over an older server read.
  const booking =
    savedBooking && ENDED_STATUSES.has(savedBooking.status)
      ? savedBooking
      : bookingQuery.data ?? savedBooking;
  const itinerary = itineraryQuery.data;

  const status =
    outbound?.kind === "itinerary" ? itinerary?.status : booking?.status;
  const ended = Boolean(status && ENDED_STATUSES.has(status));
  const secured =
    outbound?.kind === "itinerary"
      ? status === "confirmed"
      : status === "confirmed" ||
        status === "completed" ||
        Boolean(booking?.reservationActive);

  useEffect(() => {
    if (ended) setPendingReturn(null);
  }, [ended, setPendingReturn]);

  if (!hydrated || !pendingReturn?.outboundTripIds || !secured || ended) {
    return null;
  }

  // Same search as the outbound, opened on its return leg.
  const qs = new URLSearchParams({
    from: pendingReturn.to,
    to: pendingReturn.from,
    date: pendingReturn.outboundDate,
    returnDate: pendingReturn.date,
    tripType: "round-trip",
    leg: "return",
    pax: String(pendingReturn.pax),
  });

  return (
    <div
      className={cn(
        "relative flex flex-col gap-3 rounded-xl border border-primary-200 bg-primary-50 p-4 pr-10 sm:flex-row sm:items-center sm:justify-between dark:border-primary-900 dark:bg-primary-950/50",
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-500 text-white">
          <ArrowsCounterClockwise size={18} weight="bold" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{t("title")}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <span>{pendingReturn.fromName}</span>
            <ArrowRight size={12} weight="bold" aria-hidden="true" />
            <span>{pendingReturn.toName}</span>
            <span>·</span>
            <span className="font-date">
              {formatDate(pendingReturn.date, locale, {
                weekday: "short",
                day: "numeric",
                month: "short",
              })}
            </span>
          </p>
        </div>
      </div>
      <Link
        href={`/${locale}/search?${qs.toString()}`}
        className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-primary-500 px-4 text-sm font-medium text-white hover:bg-primary-600"
      >
        {t("cta")}
      </Link>
      <button
        type="button"
        onClick={() => setPendingReturn(null)}
        aria-label={t("dismiss")}
        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-primary-100 hover:text-foreground dark:hover:bg-primary-900/60"
      >
        <X size={14} weight="bold" />
      </button>
    </div>
  );
}
