"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Ticket } from "@phosphor-icons/react";
import { cn, formatDate, formatTime, realEmail } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { useStartChat } from "../hooks/use-support";
import { ticketStatus, type TicketStatusKey } from "../lib/ticket-status";
import type { SupportConversation, TicketPreview } from "../types";

const MAX_SEATS = 3;

const GOOD = "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200";
const WAITING = "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200";
const BAD = "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200";
const OVER = "bg-muted text-muted-foreground";
const TONE: Record<TicketStatusKey, string> = {
  tripCancelled: BAD,
  missed: BAD,
  cancelled: OVER,
  expired: OVER,
  refunded: OVER,
  reserved: WAITING,
  waitingPayment: WAITING,
  checkedIn: GOOD,
  used: GOOD,
  confirmed: GOOD,
};

const linkClass =
  "inline-flex min-h-[36px] items-center text-sm font-medium text-primary-600 underline-offset-4 hover:underline disabled:opacity-50 dark:text-primary-400";

export function TicketCard({
  preview,
  recipient,
}: {
  preview: TicketPreview;
  recipient: SupportConversation["recipient"];
}) {
  const t = useTranslations("support.ticket");
  const locale = useLocale();
  const user = useAuthStore((s) => s.user);
  const startChat = useStartChat();

  if (preview.trips.length === 0) {
    return (
      <div className="w-full max-w-sm rounded-xl border border-border bg-card px-3 py-2 text-sm">
        <span className="font-medium tabular-nums text-foreground">{preview.code}</span>
        <p className="text-muted-foreground">{t("unavailable")}</p>
      </div>
    );
  }

  const reference = preview.reference ?? preview.code;
  const manage = new URLSearchParams({ ref: reference });
  const contact = user?.phoneNumber || realEmail(user?.email);
  if (contact) manage.set("contact", contact);

  return (
    <div className="w-full max-w-sm divide-y divide-border rounded-xl border border-border bg-card text-sm text-foreground">
      <div className="flex items-center gap-2 px-3 py-2">
        <Ticket size={16} weight="fill" aria-hidden="true" className="shrink-0 text-primary-600" />
        <span className="font-medium tabular-nums">{reference}</span>
      </div>
      {preview.trips.map((trip) => {
        const statuses = trip.seats.map((seat) => ticketStatus(trip, seat.status));
        const same = new Set(statuses).size <= 1;
        const main = statuses[0] ?? ticketStatus(trip);
        const otherBranch = trip.locationId !== recipient.locationId;
        return (
          <div key={`${trip.tripId}-${trip.locationId}`} className="space-y-0.5 px-3 py-2">
            <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
              <span className="font-medium">
                {trip.origin} → {trip.destination}
              </span>
              {same ? (
                <span className={cn("rounded-md px-1.5 py-0.5 text-xs font-medium", TONE[main])}>
                  {t(`status.${main}`)}
                </span>
              ) : null}
            </div>
            <p className="text-muted-foreground">
              {formatDate(trip.departureAt, locale)}, {formatTime(trip.departureAt, locale)}
              {trip.boarding ? ` · ${trip.boarding}` : ""}
            </p>
            <p className="text-muted-foreground">{trip.operatorName}</p>
            {trip.seats.length > 0 ? (
              <ul>
                {trip.seats.slice(0, MAX_SEATS).map((seat, i) => (
                  <li key={seat.ticketId}>
                    {t("seat", { seat: seat.seatNumber })} · {seat.passengerName}
                    {same ? null : ` · ${t(`status.${statuses[i]}`)}`}
                  </li>
                ))}
                {trip.seats.length > MAX_SEATS ? (
                  <li className="text-muted-foreground">
                    {t("more", { count: trip.seats.length - MAX_SEATS })}
                  </li>
                ) : null}
              </ul>
            ) : null}
            {otherBranch ? (
              <button
                type="button"
                disabled={startChat.isPending}
                onClick={() =>
                  startChat.mutate({ recipient: "agency", code: preview.code, tripId: trip.tripId })
                }
                className={linkClass}
              >
                {t("chatWith", { branch: `${trip.operatorName}, ${trip.branchName}` })}
              </button>
            ) : null}
          </div>
        );
      })}
      {preview.access === "full" ? (
        <div className="px-3 py-1">
          <Link href={`/${locale}/manage?${manage.toString()}`} className={linkClass}>
            {t("open")}
          </Link>
        </div>
      ) : (
        <p className="px-3 py-2 text-muted-foreground">{t("notLinked")}</p>
      )}
    </div>
  );
}
