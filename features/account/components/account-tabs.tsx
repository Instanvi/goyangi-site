"use client";

import { useTranslations } from "next-intl";
import {
  ClockCountdown,
  CreditCard,
  Percent,
  Receipt,
  Ticket,
} from "@phosphor-icons/react";
import {
  ACCOUNT_TABS,
  ACCOUNT_TAB_LABEL_KEYS,
  type AccountTab,
} from "@/features/account/constants";
import { cn } from "@/lib/utils";

const ACCOUNT_TAB_ICONS = {
  reservations: ClockCountdown,
  bookings: Receipt,
  tickets: Ticket,
  payments: CreditCard,
  promocodes: Percent,
} as const;

interface AccountTabsProps {
  activeTab: AccountTab;
  onChange: (tab: AccountTab) => void;
  counts: Record<AccountTab, number>;
}

export function AccountTabs({ activeTab, onChange, counts }: AccountTabsProps) {
  const t = useTranslations("account");

  return (
    <div
      role="tablist"
      aria-label="Account sections"
      className="mt-6 grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-1.5 sm:grid-cols-5"
    >
      {ACCOUNT_TABS.map((tabId) => {
        const Icon = ACCOUNT_TAB_ICONS[tabId];
        const active = activeTab === tabId;
        return (
          <button
            key={tabId}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tabId)}
            className={cn(
              "flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-xs font-medium transition-colors sm:text-sm",
              active
                ? "bg-primary-500 text-white shadow-xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon
              size={16}
              weight={active ? "fill" : "regular"}
              aria-hidden="true"
            />
            <span>{t(ACCOUNT_TAB_LABEL_KEYS[tabId])}</span>
            <span
              className={cn(
                "tabular-nums rounded-full px-1.5 py-0.5 text-[11px]",
                active
                  ? "bg-white/20 text-white"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {counts[tabId]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
