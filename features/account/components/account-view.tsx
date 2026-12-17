"use client";

import { useState } from "react";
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
import { AccountTabs } from "@/features/account/components/account-tabs";
import { AccountTicketsTab } from "@/features/account/components/account-tickets-tab";
import { useAuthStore } from "@/store/auth";
import { AuthForm } from "@/components/auth/AuthForm";

export default function AccountPage() {
  const { user, isOfflineDemo, setSession } = useAuthStore();
  const [activeTab, setActiveTab] = useState<AccountTab>("reservations");

  const sessionQuery = useQuery({
    queryKey: ["account-session"],
    queryFn: async () => {
      const res = await getAccountProfile();
      if (res.user) {
        setSession(res.user, res.isOfflineDemo);
      }
      return res;
    },
    staleTime: 60_000,
  });

  const checkingSession = sessionQuery.isPending && !user;

  const { data: reservations = [], isLoading: reservationsLoading } = useQuery({
    queryKey: ["account-reservations", user?.id],
    queryFn: getAccountReservations,
    enabled: Boolean(user),
    refetchInterval: 15_000,
  });

  const { data: bookings = [], isLoading: bookingsLoading } = useQuery({
    queryKey: ["account-bookings", user?.id],
    queryFn: getAccountBookings,
    enabled: Boolean(user),
  });

  const { data: tickets = [], isLoading: ticketsLoading } = useQuery({
    queryKey: ["account-tickets", user?.id],
    queryFn: getAccountTickets,
    enabled: Boolean(user),
  });

  const { data: payments = [], isLoading: paymentsLoading } = useQuery({
    queryKey: ["account-payments", user?.id],
    queryFn: getAccountPayments,
    enabled: Boolean(user),
  });

  const { data: promocodes = [] } = useQuery({
    queryKey: ["account-promocodes", user?.id],
    queryFn: getAccountPromocodes,
    enabled: Boolean(user),
  });

  if (checkingSession && !user) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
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

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <AccountProfileHeader user={user} isOfflineDemo={isOfflineDemo} />

      <AccountTabs
        activeTab={activeTab}
        onChange={setActiveTab}
        counts={{
          reservations: reservations.length,
          bookings: bookings.length,
          tickets: tickets.length,
          payments: payments.length,
          promocodes: promocodes.length,
        }}
      />

      <div className="mt-5">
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
          <AccountPaymentsTab payments={payments} isLoading={paymentsLoading} />
        ) : null}

        {activeTab === "promocodes" ? (
          <AccountPromocodesTab userId={user.id} />
        ) : null}
      </div>
    </main>
  );
}
