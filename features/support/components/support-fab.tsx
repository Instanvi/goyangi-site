"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ChatCircleDots } from "@phosphor-icons/react";
import { SupportUnreadDot } from "./unread-dot";

/** Floating way into the chat. Hidden while booking, where it would cover the pay bar. */
export function SupportFab() {
  const t = useTranslations("support");
  const locale = useLocale();
  const pathname = usePathname();
  if (pathname.startsWith(`/${locale}/booking`) || pathname.startsWith(`/${locale}/help/chat`)) {
    return null;
  }
  return (
    <Link
      href={`/${locale}/help/chat`}
      title={t("title")}
      className="no-print fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-30 flex size-14 items-center justify-center rounded-full bg-primary-600 text-white shadow-lg ring-2 ring-white/80 transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-300 md:bottom-6 md:right-6 dark:ring-white/20"
    >
      <ChatCircleDots size={28} weight="fill" aria-hidden="true" />
      <span className="sr-only">{t("title")}</span>
      <SupportUnreadDot className="absolute right-0.5 top-0.5 size-3" />
    </Link>
  );
}
