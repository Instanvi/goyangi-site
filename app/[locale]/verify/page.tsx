import type { Metadata } from "next";
import { Suspense } from "react";
import ManageBookingPage from "@/features/manage/components/manage-view";
import { Skeleton } from "@/components/ui/skeleton";
import { localeAlternates, seoKeywords } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isFr = locale.startsWith("fr");
  return {
    title: isFr ? "Vérifier un billet" : "Verify ticket",
    description: isFr
      ? "Vérifiez un code BK- ou TKT- Goyanki sans téléphone."
      : "Check a Goyanki BK- or TKT- code without a phone number.",
    keywords: seoKeywords(locale),
    alternates: localeAlternates("/verify", locale),
  };
}

function VerifyPageSkeleton() {
  return (
    <main
      className="mx-auto w-full max-w-3xl px-4 pb-24 pt-8 sm:px-6 lg:px-8"
      role="status"
      aria-busy="true"
      aria-label="Loading verify form"
    >
      <div className="mb-6 space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-11 w-full rounded-lg" />
          <Skeleton className="h-3 w-64" />
        </div>
        <Skeleton className="h-11 w-full rounded-lg sm:w-40" />
      </div>
      <div className="mt-6 space-y-3 rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-20" />
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </main>
  );
}

export default function VerifyTicketsPage() {
  return (
    <Suspense fallback={<VerifyPageSkeleton />}>
      <ManageBookingPage forcedMode="verify" />
    </Suspense>
  );
}
