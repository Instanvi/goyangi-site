"use client";

import { Suspense } from "react";
import { useTranslations } from "next-intl";
import ManageBookingPage from "@/features/manage/components/manage-view";
import { Skeleton } from "@/components/ui/skeleton";

function HomeVerifySkeleton() {
  return (
    <div
      className="space-y-5"
      role="status"
      aria-busy="true"
      aria-label="Loading verify form"
    >
      <Skeleton className="h-11 w-full max-w-md rounded-xl" />
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-44" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-12 w-14 rounded-xl" />
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-10 rounded-xl sm:w-11" />
          ))}
        </div>
      </div>
      <div className="flex justify-start">
        <Skeleton className="h-12 w-full rounded-lg sm:w-36" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/** Home section: verify a BK-/TKT- booking code (same width as other home blocks). */
export function HomeBookingVerify() {
  const t = useTranslations("home");

  return (
    <section
      id="verify-booking"
      className="w-full border-y border-border/60 bg-primary-50/50 dark:bg-primary-950/40"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <h2 className="font-heading text-lg font-medium tracking-tight text-foreground sm:text-xl">
          {t("verifyTitle")}
        </h2>

        <div className="mt-8">
          <Suspense fallback={<HomeVerifySkeleton />}>
            <ManageBookingPage forcedMode="verify" embedded />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
