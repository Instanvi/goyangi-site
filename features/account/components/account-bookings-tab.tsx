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
        <li
          key={b.id}
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="tabular-nums font-heading text-base font-medium text-foreground">
                {b.reference}
              </span>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize",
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
            <div className="tabular-nums font-heading text-base font-medium text-primary-600 dark:text-primary-400">
              {formatXAF(b.totalMinor, locale)}
            </div>
            <button
              type="button"
              className="text-xs font-medium text-muted-foreground hover:text-primary-600 dark:hover:text-primary-400"
              onClick={onViewTickets}
            >
              {t("viewTickets")}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
