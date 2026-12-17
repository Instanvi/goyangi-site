import type { Metadata } from "next";
import { Suspense } from "react";
import ManageBookingPage from "@/features/manage/components/manage-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Manage booking",
  robots: { index: false, follow: false },
};

function ManagePageSkeleton() {
  return (
    <main
      className="mx-auto w-full max-w-3xl px-4 pb-24 pt-8 sm:px-6 lg:px-8"
      role="status"
      aria-busy="true"
      aria-label="Loading manage booking"
    >
      <div className="mb-6 space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-full max-w-lg" />
      </div>
      <div className="mb-4 flex gap-2">
        <Skeleton className="h-10 w-28 rounded-lg" />
        <Skeleton className="h-10 w-28 rounded-lg" />
      </div>
      <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
        <Skeleton className="h-11 w-full rounded-lg sm:w-36" />
      </div>
      <span className="sr-only">Loading…</span>
    </main>
  );
}

export default function ManagePage() {
  return (
    <Suspense fallback={<ManagePageSkeleton />}>
      <ManageBookingPage />
    </Suspense>
  );
}
