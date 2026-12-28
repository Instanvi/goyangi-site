"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function BookingBackLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-4">
      <Link
        href={href}
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={16} weight="bold" />
        {children}
      </Link>
    </div>
  );
}

export function BookingLoading() {
  const t = useTranslations("checkout");
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center text-sm text-muted-foreground">
      {t("loading")}
    </main>
  );
}

export function NoSeatsState({ seatsHref }: { seatsHref: string }) {
  const t = useTranslations("checkout");
  return (
    <main className="mx-auto flex min-h-[40vh] w-full max-w-xl flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      <p className="text-sm text-muted-foreground">{t("noSeats")}</p>
      <Button asChild variant="outline" size="sm">
        <Link href={seatsHref}>{t("chooseSeats")}</Link>
      </Button>
    </main>
  );
}

export function BookingAlert({
  message,
  actionLabel,
  onAction,
  className,
}: {
  message: string;
  actionLabel: string;
  onAction: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300",
        className
      )}
    >
      <span>{message}</span>
      <Button type="button" variant="destructive" size="sm" onClick={onAction}>
        {actionLabel}
      </Button>
    </div>
  );
}

export function MobileBookingBar({
  label,
  amount,
  children,
}: {
  label: string;
  amount: string;
  children: ReactNode;
}) {
  return (
    <div className="pb-safe fixed inset-x-0 bottom-[64px] z-30 border-t border-border bg-background/95 px-4 pt-3 backdrop-blur-md md:bottom-0 lg:hidden">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
            {label}
          </div>
          <div className="tabular-nums font-heading text-lg font-medium text-foreground">
            {amount}
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
