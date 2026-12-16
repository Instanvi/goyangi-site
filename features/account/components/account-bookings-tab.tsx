"use client";

import { useLocale, useTranslations } from "next-intl";
import type { AccountBookingItem } from "@/lib/types";
import { accountStatusPill } from "@/features/account/lib/status-pill";
import { EmptyAccountState } from "@/features/account/components/empty-account-state";
import { cn, formatDate, formatXAF } from "@/lib/utils";

interface AccountBookingsTabProps {
  bookings: AccountBookingItem[];
  isLoading: boolean;
  onViewTickets: () => void;
}

export function AccountBookingsTab({
  bookings,
  isLoading,
  onViewTickets,
}: AccountBookingsTabProps) {
  const t = useTranslations("account");
  const locale = useLocale();

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-2xl border border-border bg-card"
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
    <div className="space-y-3">
      {bookings.map((b) => (
        <div
          key={b.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5"
        >
          <div>
            <div className="flex items-center gap-2.5">
              <span className="tabular-nums font-heading text-base font-extrabold text-foreground">
                {b.reference}
              </span>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize",
                  accountStatusPill(b.status)
                )}
              >
                {b.status}
              </span>
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {formatDate(b.createdAt, locale)} · {b.channel}
            </div>
          </div>
          <div className="text-right">
            <div className="tabular-nums font-heading text-base font-extrabold text-primary-600 dark:text-primary-400">
              {formatXAF(b.totalMinor, locale)}
            </div>
            <button
              type="button"
              className="text-xs font-semibold text-muted-foreground hover:text-primary-600 dark:hover:text-primary-400"
              onClick={onViewTickets}
            >
              {t("viewTickets")}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
