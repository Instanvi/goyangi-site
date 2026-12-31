"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import {
  MagnifyingGlass,
  Question,
  Ticket,
  UserCircle,
} from "@phosphor-icons/react";
import {
  getAccountBookings,
  getAccountTickets,
} from "@/lib/api/auth";
import { SupportUnreadDot } from "@/features/support/components/unread-dot";
import { useAuthStore } from "@/store/auth";
import { cn } from "@/lib/utils";

export function BottomTabBar() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);

  const prefetchAccount = () => {
    if (!userId) return;
    void queryClient.prefetchQuery({
      queryKey: ["account-bookings", userId],
      queryFn: getAccountBookings,
      staleTime: 60_000,
    });
    void queryClient.prefetchQuery({
      queryKey: ["account-tickets", userId],
      queryFn: getAccountTickets,
      staleTime: 60_000,
    });
  };

  const tabs = [
    {
      href: `/${locale}`,
      label: t("search"),
      icon: MagnifyingGlass,
      isActive:
        pathname === `/${locale}` ||
        pathname === `/${locale}/` ||
        pathname.startsWith(`/${locale}/search`),
    },
    {
      href: `/${locale}/manage`,
      label: t("trips"),
      icon: Ticket,
      isActive: pathname.startsWith(`/${locale}/manage`),
    },
    {
      href: `/${locale}/help`,
      label: t("help"),
      icon: Question,
      isActive: pathname.startsWith(`/${locale}/help`),
    },
    {
      href: `/${locale}/account`,
      label: t("account"),
      icon: UserCircle,
      isActive:
        pathname.startsWith(`/${locale}/account`) ||
        pathname.startsWith(`/${locale}/login`),
      onPrefetch: prefetchAccount,
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 px-2 pt-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.label}
              href={tab.href}
              onMouseEnter={tab.onPrefetch}
              onFocus={tab.onPrefetch}
              className={cn(
                "relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium transition-colors",
                tab.isActive
                  ? "text-primary-600 dark:text-primary-400"
                  : "text-neutral-500 hover:text-foreground dark:text-neutral-400"
              )}
            >
              <Icon
                size={22}
                weight={tab.isActive ? "fill" : "regular"}
                aria-hidden="true"
              />
              <span>{tab.label}</span>
              {tab.href.endsWith("/help") ? (
                <SupportUnreadDot className="absolute left-1/2 top-1.5 ml-2" />
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
