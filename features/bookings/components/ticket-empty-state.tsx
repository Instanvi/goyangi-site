"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { BrandMark } from "@/components/brand/BrandMark";

export function TicketEmptyState() {
  const t = useTranslations("ticket");
  const locale = useLocale();

  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <BrandMark className="mx-auto h-12 w-12" />
      <h1 className="mt-4 font-heading text-2xl font-medium text-foreground">
        {t("noTicketTitle")}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("noTicketBody")}</p>
      <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <Link
          href={`/${locale}/manage`}
          className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-border px-6 text-sm font-medium text-foreground"
        >
          {t("myTrips")}
        </Link>
        <Link
          href={`/${locale}`}
          className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-primary-500 px-6 text-sm font-medium text-white"
        >
          {t("bookAnother")}
        </Link>
      </div>
    </main>
  );
}
