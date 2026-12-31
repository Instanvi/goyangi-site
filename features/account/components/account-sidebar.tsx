"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ChatCircleDots,
  ClockCountdown,
  CreditCard,
  Percent,
  Receipt,
  Star,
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
  reviews: Star,
} as const;

interface AccountSidebarProps {
  activeTab: AccountTab;
  onChange: (tab: AccountTab) => void;
  counts: Record<AccountTab, number>;
}

export function AccountSidebar({
  activeTab,
  onChange,
  counts,
}: AccountSidebarProps) {
  const t = useTranslations("account");
  const locale = useLocale();

  return (
    <nav
      aria-label="Account sections"
      className="w-full md:sticky md:top-20 md:w-56 md:shrink-0 lg:w-60"
    >
      <ul className="flex flex-col gap-1 rounded-xl border border-border bg-card p-1.5">
        {ACCOUNT_TABS.map((tabId) => {
          const Icon = ACCOUNT_TAB_ICONS[tabId];
          const active = activeTab === tabId;
          return (
            <li key={tabId}>
              <button
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onChange(tabId)}
                className={cn(
                  "flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium transition-colors",
                  active
                    ? "bg-primary-500 text-white shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon
                  size={18}
                  weight={active ? "fill" : "regular"}
                  aria-hidden="true"
                  className="shrink-0"
                />
                <span className="min-w-0 flex-1 truncate">
                  {t(ACCOUNT_TAB_LABEL_KEYS[tabId])}
                </span>
                <span
                  className={cn(
                    "tabular-nums rounded-md px-1.5 py-0.5 text-[11px]",
                    active
                      ? "bg-white/20 text-white"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {counts[tabId]}
                </span>
              </button>
            </li>
          );
        })}
        <li>
          <Link
            href={`/${locale}/help/chat`}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ChatCircleDots size={18} aria-hidden="true" className="shrink-0" />
            {t("supportChat")}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
