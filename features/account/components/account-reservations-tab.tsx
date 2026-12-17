"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type { AccountReservationItem } from "@/lib/api/auth";
import { EmptyAccountState } from "@/features/account/components/empty-account-state";
import { useAuthStore } from "@/store/auth";
import { formatDate, formatTime, formatXAF } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface AccountReservationsTabProps {
  reservations: AccountReservationItem[];
  isLoading: boolean;
}

function useCountdown(expiresAt: string | null) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => {
      setSeconds(
        Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000))
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);
  return seconds;
}

function ReservationCard({ item }: { item: AccountReservationItem }) {
  const t = useTranslations("account");
  const locale = useLocale();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const seconds = useCountdown(item.expiresAt);
  const mm = Math.floor(seconds / 60);
  const ss = seconds % 60;

  const contact = user?.phoneNumber || user?.email || "";

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-heading text-base font-extrabold text-foreground">
            {item.routeName ?? item.reference}
          </div>
          <div className="tabular-nums mt-1 text-xs text-muted-foreground">
            {item.departureAt
              ? `${formatDate(item.departureAt, locale)} · ${formatTime(item.departureAt, locale)}`
              : null}{" "}
            · Seats {item.seatNumbers.join(", ")} · {item.reference}
          </div>
          <div className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
            {seconds > 0
              ? `Hold expires in ${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`
              : "Hold expired"}
          </div>
          <div className="tabular-nums mt-1 text-xs text-muted-foreground">
            Due to book: {formatXAF(item.amountDueToBookMinor, locale)}
          </div>
        </div>
        <Button
          type="button"
          disabled={!item.canBook || seconds <= 0}
          onClick={() => {
            const params = new URLSearchParams({
              ref: item.reference,
              action: "confirm",
            });
            if (contact) params.set("contact", contact);
            router.push(`/${locale}/manage?${params.toString()}`);
          }}
        >
          {t("bookReservation") ?? "Book"}
        </Button>
      </div>
    </div>
  );
}

export function AccountReservationsTab({
  reservations,
  isLoading,
}: AccountReservationsTabProps) {
  const t = useTranslations("account");
  const locale = useLocale();

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl border border-border bg-card"
          />
        ))}
      </div>
    );
  }

  if (reservations.length === 0) {
    return (
      <EmptyAccountState
        title={t("emptyReservations") ?? "No active reservations"}
        subtitle={
          t("emptyReservationsHint") ??
          "When you pay a reservation fee, your hold appears here with time left."
        }
        ctaLabel={t("searchTrips") ?? "Find a trip"}
        href={`/${locale}`}
      />
    );
  }

  return (
    <div className="space-y-3">
      {reservations.map((item) => (
        <ReservationCard key={item.bookingId} item={item} />
      ))}
    </div>
  );
}
