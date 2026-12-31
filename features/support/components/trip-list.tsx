"use client";

import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { CaretRight } from "@phosphor-icons/react";
import { Skeleton } from "@/components/ui/skeleton";
import { getAccountBookings, getAccountTickets } from "@/lib/api/auth";
import { formatDate, formatTime } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";

const MAX_TRIPS = 10;

/** The passenger's latest bookings. A connecting trip is one row, with its `IT-` reference. */
export function TripList({ onPick }: { onPick: (reference: string) => void }) {
  const t = useTranslations("support");
  const locale = useLocale();
  const userId = useAuthStore((s) => s.user?.id);
  const bookings = useQuery({
    queryKey: ["account-bookings", userId],
    queryFn: getAccountBookings,
    enabled: Boolean(userId),
    retry: 1,
  });
  const tickets = useQuery({
    queryKey: ["account-tickets", userId],
    queryFn: getAccountTickets,
    enabled: Boolean(userId),
    retry: 1,
  });

  if (bookings.isPending) {
    return (
      <div className="space-y-2" aria-label={t("loading")}>
        <Skeleton className="h-14 w-full rounded-lg" />
        <Skeleton className="h-14 w-full rounded-lg" />
      </div>
    );
  }
  if (bookings.isError) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("errors.generic")}{" "}
        <button
          type="button"
          className="font-medium text-primary-600 underline-offset-4 hover:underline"
          onClick={() => void bookings.refetch()}
        >
          {t("tryAgain")}
        </button>
      </p>
    );
  }

  const trips = new Map<string, { route?: string; departureAt?: string }>();
  for (const booking of bookings.data) {
    const reference = booking.itineraryReference ?? booking.reference;
    if (trips.has(reference)) continue;
    const ticket = tickets.data?.find((item) => item.bookingId === booking.id);
    trips.set(reference, { route: ticket?.routeName, departureAt: ticket?.departureAt });
  }
  if (trips.size === 0) return <p className="text-sm text-muted-foreground">{t("noTrips")}</p>;

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
      {[...trips].slice(0, MAX_TRIPS).map(([reference, trip]) => (
        <li key={reference}>
          <button
            type="button"
            onClick={() => onPick(reference)}
            className="flex min-h-[52px] w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-foreground">
                {trip.route ?? reference}
              </span>
              <span className="block truncate text-muted-foreground">
                {trip.route ? reference : null}
                {trip.departureAt
                  ? ` · ${formatDate(trip.departureAt, locale)}, ${formatTime(trip.departureAt, locale)}`
                  : null}
              </span>
            </span>
            <CaretRight size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  );
}
