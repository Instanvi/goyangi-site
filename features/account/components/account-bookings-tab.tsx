"use client";

import { memo } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import type { AccountBookingItem } from "@/lib/types";
import { CountdownPill } from "@/components/checkout/CountdownPill";
import { BookingKindBadge } from "@/features/bookings/components/booking-kind-badge";
import { accountStatusPill } from "@/features/account/lib/status-pill";
import { EmptyAccountState } from "@/features/account/components/empty-account-state";
import { useAuthStore } from "@/store/auth";
import { cn, formatDate, formatXAF } from "@/lib/utils";

interface AccountBookingsTabProps {
  bookings: AccountBookingItem[];
  isLoading: boolean;
  onViewTickets: () => void;
}

const BookingRow = memo(function BookingRow({
  b,
  onViewTickets,
}: {
  b: AccountBookingItem;
  onViewTickets: () => void;
}) {
  const t = useTranslations("account");
  const locale = useLocale();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const kind = b.kind ?? "booking";
  const isPending = b.status === "pending";
  const isAwaitingPayment = isPending && kind === "booking";
  const contact = user?.phoneNumber || user?.email || "";

  const statusText = isAwaitingPayment
    ? t("statusAwaitingPayment")
    : isPending && kind === "reservation"
      ? t("statusReserved")
      : b.status;

  const openManage = () => {
    const params = new URLSearchParams({
      ref: b.itineraryReference ?? b.reference,
    });
    if (contact) params.set("contact", contact);
    router.push(`/${locale}/manage?${params.toString()}`);
  };
  const confirmed = b.status === "confirmed" && !b.itineraryReference;
  const handleAction = () => (confirmed ? onViewTickets() : openManage());

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="tabular-nums font-heading text-base font-medium text-foreground">
            {b.reference}
          </span>
          <BookingKindBadge
            kind={kind}
            label={kind === "reservation" ? t("kindReservation") : t("kindBooking")}
          />
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize",
              accountStatusPill(b.status)
            )}
          >
            {statusText}
          </span>
          {isAwaitingPayment && b.expiresAt ? (
            <CountdownPill
              expiresAt={b.expiresAt}
              label={(time) => t("payWindowCountdown", { time })}
            />
          ) : null}
        </div>
        <div className="mt-1 text-xs text-muted-foreground">
          {formatDate(b.createdAt, locale)} · {b.itineraryReference ?? b.channel}
        </div>
      </div>
      <div className="text-right">
        <div className="tabular-nums font-heading text-base font-medium text-primary-600 dark:text-primary-400">
          {formatXAF(b.totalMinor, locale)}
        </div>
        <div className="flex justify-end gap-3">
          {confirmed ? (
            <button
              type="button"
              className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
              onClick={openManage}
            >
              {t("manageBooking")}
            </button>
          ) : null}
          <button
            type="button"
            className="text-xs font-medium text-muted-foreground hover:text-primary-600 dark:hover:text-primary-400"
            onClick={handleAction}
          >
            {confirmed ? t("viewTickets") : t("viewDetails")}
          </button>
        </div>
      </div>
    </li>
  );
});

export function AccountBookingsTab({
  bookings,
  isLoading,
  onViewTickets,
}: AccountBookingsTabProps) {
  const t = useTranslations("account");
  const locale = useLocale();

  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-20 animate-pulse bg-muted/40",
              i > 0 && "border-t border-border"
            )}
          />
        ))}
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <EmptyAccountState
        title={t("emptyBookings")}
        ctaLabel={t("searchBuses")}
        href={`/${locale}`}
      />
    );
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {bookings.map((b) => (
        <BookingRow key={b.id} b={b} onViewTickets={onViewTickets} />
      ))}
    </ul>
  );
}
