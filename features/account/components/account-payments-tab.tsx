"use client";

import { useLocale, useTranslations } from "next-intl";
import type { AccountPaymentItem } from "@/lib/types";
import { accountStatusPill } from "@/features/account/lib/status-pill";
import { EmptyAccountState } from "@/features/account/components/empty-account-state";
import { cn, formatDate, formatXAF } from "@/lib/utils";

interface AccountPaymentsTabProps {
  payments: AccountPaymentItem[];
  isLoading: boolean;
}

export function AccountPaymentsTab({
  payments,
  isLoading,
}: AccountPaymentsTabProps) {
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

  if (payments.length === 0) {
    return (
      <EmptyAccountState
        title={t("emptyPayments")}
        ctaLabel={t("searchBuses")}
        href={`/${locale}`}
      />
    );
  }

  return (
    <div className="space-y-3">
      {payments.map((p) => (
        <div
          key={p.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5"
        >
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-heading text-sm font-medium capitalize text-foreground">
                {p.method.replace("_", " ")}
              </span>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize",
                  accountStatusPill(p.status)
                )}
              >
                {p.status}
              </span>
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {formatDate(p.paidAt ?? p.createdAt, locale)}
            </div>
          </div>
          <div className="tabular-nums font-heading text-base font-medium text-foreground">
            {formatXAF(p.amountMinor, locale)}
          </div>
        </div>
      ))}
    </div>
  );
}
