"use client";

import { memo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type { AccountReservationItem } from "@/lib/api/auth";
import { CountdownPill } from "@/components/checkout/CountdownPill";
import { BookingKindBadge } from "@/features/bookings/components/booking-kind-badge";
import { useCountdown } from "@/lib/hooks/use-countdown";
import { EmptyAccountState } from "@/features/account/components/empty-account-state";
import { useAuthStore } from "@/store/auth";
import { cn, formatDate, formatTime, formatXAF } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface AccountReservationsTabProps {
  reservations: AccountReservationItem[];
  isLoading: boolean;
}

const ReservationRow = memo(function ReservationRow({
  item,
}: {
  item: AccountReservationItem;
}) {
  const t = useTranslations("account");
  const locale = useLocale();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const seconds = useCountdown(item.expiresAt);
  const expired = seconds !== null && seconds <= 0;
  const contact = user?.phoneNumber || user?.email || "";

  return (
    <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <div className="font-heading text-base font-medium text-foreground">
            {item.routeName ?? item.reference}
          </div>
          <BookingKindBadge kind="reservation" label={t("kindReservation")} />
        </div>
        <div className="mt-1 text-xs text-muted-foreground">
          {item.departureAt
            ? `${formatDate(item.departureAt, locale)} · ${formatTime(item.departureAt, locale)}`
            : null}
          {item.seatNumbers.length > 0
            ? ` · ${t("seats", { seats: item.seatNumbers.join(", ") })}`
            : null}
        </div>
        <div className="tabular-nums mt-1 text-[11px] text-muted-foreground">
          {item.reference}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
        <CountdownPill
          expiresAt={item.expiresAt}
          label={(time) => t("expiresIn", { time })}
          expiredLabel={t("holdExpired")}
          className="py-1 text-xs"
        />

        <div className="text-right">
          <div className="tabular-nums text-sm font-medium text-foreground">
            {formatXAF(item.amountDueToBookMinor, locale)}
          </div>
          <div className="text-[11px] text-muted-foreground">{t("dueToBook")}</div>
        </div>

        <Button
          type="button"
          disabled={!item.canBook || expired}
          className="min-h-[44px] shrink-0"
          onClick={() => {
            const params = new URLSearchParams({
              ref: item.reference,
              action: "confirm",
            });
            if (contact) params.set("contact", contact);
            router.push(`/${locale}/manage?${params.toString()}`);
          }}
        >
          {t("bookReservation") ?? "Book"}
        </Button>
      </div>
    </li>
  );
});

export function AccountReservationsTab({
  reservations,
  isLoading,
}: AccountReservationsTabProps) {
  const t = useTranslations("account");
  const locale = useLocale();

  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-24 animate-pulse bg-muted/40",
              i > 0 && "border-t border-border"
            )}
          />
        ))}
      </div>
    );
  }

  if (reservations.length === 0) {
    return (
      <EmptyAccountState
        title={t("emptyReservations") ?? "No active reservations"}
        subtitle={
          t("emptyReservationsHint") ??
          "When you pay a reservation fee, your hold appears here with time left."
        }
        ctaLabel={t("searchTrips") ?? "Find a trip"}
        href={`/${locale}`}
      />
    );
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {reservations.map((item) => (
        <ReservationRow key={item.bookingId} item={item} />
      ))}
    </ul>
  );
}
