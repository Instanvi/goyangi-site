"use client";

import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Percent } from "@phosphor-icons/react";
import { getAccountPromocodes } from "@/lib/api/auth";
import { EmptyAccountState } from "@/features/account/components/empty-account-state";
import { formatDate, formatXAF } from "@/lib/utils";

interface AccountPromocodesTabProps {
  userId?: string;
}

/** Admin-assigned promocodes for this account (apply at checkout). */
export function AccountPromocodesTab({ userId }: AccountPromocodesTabProps) {
  const t = useTranslations("account");
  const locale = useLocale();

  const { data: promos = [], isLoading } = useQuery({
    queryKey: ["account-promocodes", userId],
    queryFn: getAccountPromocodes,
    enabled: Boolean(userId),
  });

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

  if (promos.length === 0) {
    return (
      <EmptyAccountState
        icon={Percent}
        title={t("emptyPromocodes")}
        subtitle={t("promocodesHint")}
        ctaLabel={t("searchBuses")}
        href={`/${locale}`}
      />
    );
  }

  return (
    <div className="space-y-3">
      {promos.map((p) => (
        <div
          key={p.assignmentId}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5"
        >
          <div>
            <div className="font-heading text-base font-extrabold tracking-wide text-foreground">
              {p.code}
            </div>
            {p.label ? (
              <div className="mt-0.5 text-xs text-muted-foreground">{p.label}</div>
            ) : null}
            {p.expiresAt ? (
              <div className="mt-1 text-[11px] text-muted-foreground">
                Expires {formatDate(p.expiresAt, locale)}
              </div>
            ) : null}
          </div>
          <div className="text-right">
            <div className="tabular-nums font-heading text-base font-extrabold text-primary-600 dark:text-primary-400">
              −{formatXAF(p.discountMinor, locale)}
            </div>
            <div className="text-[11px] font-semibold text-muted-foreground">
              {t("promoApplyAtCheckout")}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
