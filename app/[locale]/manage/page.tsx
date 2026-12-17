import type { Metadata } from "next";
import { Suspense } from "react";
import ManageBookingPage from "@/features/manage/components/manage-view";

export const metadata: Metadata = {
  title: "Manage booking",
  robots: { index: false, follow: false },
};

export default function ManagePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-3xl px-4 py-16 text-sm text-muted-foreground">
          Loading…
        </main>
      }
    >
      <ManageBookingPage />
    </Suspense>
  );
}
