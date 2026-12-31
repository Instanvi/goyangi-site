"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import {
  getAccountBookings,
  getAccountPayments,
  getAccountProfile,
  getAccountPromocodes,
  getAccountReservations,
  getAccountTickets,
} from "@/lib/api/auth";
import type { AccountTab } from "@/features/account/constants";
import { AccountBookingsTab } from "@/features/account/components/account-bookings-tab";
import { AccountPaymentsTab } from "@/features/account/components/account-payments-tab";
import { AccountProfileHeader } from "@/features/account/components/account-profile-header";
import { AccountPromocodesTab } from "@/features/account/components/account-promocodes-tab";
import { AccountReservationsTab } from "@/features/account/components/account-reservations-tab";
import { AccountReviewsTab } from "@/features/account/components/account-reviews-tab";
import { AccountSidebar } from "@/features/account/components/account-sidebar";
import { AccountTicketsTab } from "@/features/account/components/account-tickets-tab";
import { HeroHeaderSentinel } from "@/components/layout/HeroHeaderSentinel";
import { reviewsService } from "@/features/reviews/reviews.service";
import { useAuthStore } from "@/store/auth";
import { AuthForm } from "@/components/auth/AuthForm";
import { ReturnTripPrompt } from "@/features/bookings/components/return-trip-prompt";

export default function AccountPage() {
  const t = useTranslations("account");
  const { user, isOfflineDemo, setSession, clearSession } = useAuthStore();
  const [activeTab, setActiveTab] = useState<AccountTab>("reservations");

  const sessionQuery = useQuery({
    queryKey: ["account-session"],
    queryFn: async () => {
      const res = await getAccountProfile();
      if (res.user) {
        setSession(res.user, res.isOfflineDemo);
      } else if (res.signedOut) {
        clearSession();
      }
      return res;
    },
    staleTime: 60_000,
    retry: 1,
  });

  const checkingSession = sessionQuery.isPending && !user && !sessionQuery.isError;

  const {
    data: reservations = [],
    isPending: reservationsLoading,
    isError: reservationsFailed,
  } = useQuery({
    queryKey: ["account-reservations", user?.id],
    queryFn: getAccountReservations,
    enabled: Boolean(user),
    refetchInterval: 15_000,
    retry: 1,
  });

  const {
    data: bookings = [],
    isPending: bookingsLoading,
    isError: bookingsFailed,
  } = useQuery({
    queryKey: ["account-bookings", user?.id],
    queryFn: getAccountBookings,
    enabled: Boolean(user),
    retry: 1,
  });

  const {
    data: tickets = [],
    isPending: ticketsLoading,
    isError: ticketsFailed,
  } = useQuery({
    queryKey: ["account-tickets", user?.id],
    queryFn: getAccountTickets,
    enabled: Boolean(user),
    retry: 1,
  });

  const {
    data: payments = [],
    isPending: paymentsLoading,
    isError: paymentsFailed,
  } = useQuery({
    queryKey: ["account-payments", user?.id],
    queryFn: getAccountPayments,
    enabled: Boolean(user),
    retry: 1,
  });

  const { data: promocodes = [] } = useQuery({
    queryKey: ["account-promocodes", user?.id],
    queryFn: getAccountPromocodes,
    enabled: Boolean(user),
    retry: 1,
  });

  const {
    data: reviewable = [],
    isPending: reviewsLoading,
    isError: reviewsFailed,
  } = useQuery({
    queryKey: ["reviews", "pending", user?.id],
    queryFn: reviewsService.pending,
    enabled: Boolean(user),
    retry: 1,
  });

  if (checkingSession && !user) {
    return (
      <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
        <div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />
        <div className="mt-6 h-64 animate-pulse rounded-2xl border border-border bg-card" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto flex min-h-[calc(100dvh-140px)] w-full max-w-md flex-col justify-center px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
          <AuthForm redirectToAccount={false} />
        </div>
      </main>
    );
  }

  const activeFailed = {
    reservations: reservationsFailed,
    bookings: bookingsFailed,
    tickets: ticketsFailed,
    payments: paymentsFailed,
    promocodes: false,
    reviews: reviewsFailed,
  }[activeTab];

  const counts = {
    reservations: reservations.length,
    bookings: bookings.length,
    tickets: tickets.length,
    payments: payments.length,
    promocodes: promocodes.length,
    reviews: reviewable.length,
  };

  return (
    <div className="pb-24">
      <section className="relative isolate -mt-[calc(var(--spacing)*14+1px)] overflow-hidden bg-primary-950 text-white lg:-mt-[calc(var(--spacing)*15+1px)]">
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#1a0505] via-[#6E0808] to-[#A00C0C]/90"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.12),transparent_55%)]"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-10 pt-24 sm:px-6 sm:pb-12 sm:pt-28 lg:px-8">
          <AccountProfileHeader user={user} isOfflineDemo={isOfflineDemo} />
        </div>
        <HeroHeaderSentinel />
      </section>

      <main className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <ReturnTripPrompt className="mb-6" />
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-8">
          <AccountSidebar
            activeTab={activeTab}
            onChange={setActiveTab}
            counts={counts}
          />

          <div className="min-w-0 flex-1">
            {activeFailed ? (
              <p
                role="alert"
                className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
              >
                {t("loadFailed")}
              </p>
            ) : null}
            {activeTab === "reservations" ? (
              <AccountReservationsTab
                reservations={reservations}
                isLoading={reservationsLoading}
              />
            ) : null}

            {activeTab === "bookings" ? (
              <AccountBookingsTab
                bookings={bookings}
                isLoading={bookingsLoading}
                onViewTickets={() => setActiveTab("tickets")}
              />
            ) : null}

            {activeTab === "tickets" ? (
              <AccountTicketsTab tickets={tickets} isLoading={ticketsLoading} />
            ) : null}

            {activeTab === "payments" ? (
              <AccountPaymentsTab
                payments={payments}
                isLoading={paymentsLoading}
              />
            ) : null}

            {activeTab === "promocodes" ? (
              <AccountPromocodesTab userId={user.id} />
            ) : null}

            {activeTab === "reviews" ? (
              <AccountReviewsTab userId={user.id} pending={reviewable} isLoading={reviewsLoading} />
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
