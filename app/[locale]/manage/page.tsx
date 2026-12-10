"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  MagnifyingGlass,
  Ticket,
  XCircle,
  QrCode,
} from "@phosphor-icons/react";
import {
  cancelOnlineBooking,
  lookupOnlineBooking,
} from "@/lib/api/trips";
import { useBookingStore } from "@/store/booking";
import type { OnlineBookingDetail } from "@/lib/types";
import { cn, formatDate, formatTime, formatXAF, normalizePhone } from "@/lib/utils";

export default function ManageBookingPage() {
  const t = useTranslations("manage");
  const locale = useLocale();
  const router = useRouter();
  const { savedBookings, setLatestBookingResponse, upsertSavedBooking } =
    useBookingStore();

  const [reference, setReference] = useState("BK-8F3K2A");
  const [contact, setContact] = useState("+237677123456");
  const [cancelReason, setCancelReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [booking, setBooking] = useState<OnlineBookingDetail | null>(null);
  const [notFound, setNotFound] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNotFound(false);
    try {
      const normRef = reference.trim().toUpperCase();
      const normContact = contact.trim();
      const fromStore = savedBookings.find((b) => {
        if (b.reference.toUpperCase() !== normRef) return false;
        if (!normContact) return true;
        const emailMatch =
          b.customer?.email?.toLowerCase() === normContact.toLowerCase();
        const phoneMatch =
          normalizePhone(b.customer?.phone ?? "") === normalizePhone(normContact);
        return emailMatch || phoneMatch;
      });

      const found =
        fromStore ?? (await lookupOnlineBooking(normRef, normContact));

      if (!found) {
        setBooking(null);
        setNotFound(true);
      } else {
        setBooking(found);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!booking) return;
    setCancelling(true);
    try {
      const contactValue =
        contact.trim() ||
        booking.customer?.phone ||
        booking.customer?.email ||
        "";
      const updated =
        (await cancelOnlineBooking(booking.reference, {
          contact: contactValue,
          reason: cancelReason.trim() || "Customer requested cancellation",
        })) ?? {
          ...booking,
          status: "cancelled" as const,
          cancelledAt: new Date().toISOString(),
          cancelReason: cancelReason.trim() || "Customer requested cancellation",
          tickets: booking.tickets.map((tk) => ({
            ...tk,
            status: "cancelled" as const,
          })),
        };
      setBooking(updated);
      upsertSavedBooking(updated);
      toast.info(t("cancelConfirm"));
    } finally {
      setCancelling(false);
    }
  };

  const handleViewTicket = (b: OnlineBookingDetail) => {
    const tripId = b.tickets[0]?.tripId ?? "trip";
    setLatestBookingResponse({
      booking: b,
      payment: null,
      checkoutUrl: null,
      instructions: null,
    });
    router.push(`/${locale}/booking/${tripId}/ticket`);
  };

  const statusBadge = (status: OnlineBookingDetail["status"]) => {
    if (status === "confirmed") {
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300";
    }
    if (status === "pending") {
      return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300";
    }
    return "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300";
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      {/* Lookup Form */}
      <form
        onSubmit={handleLookup}
        className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="bookingReference"
              className="mb-1.5 block text-sm font-semibold text-foreground"
            >
              {t("codeLabel")}
            </label>
            <input
              id="bookingReference"
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. BK-8F3K2A"
              required
              className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base uppercase text-foreground outline-none focus:border-primary-500"
            />
          </div>

          <div>
            <label
              htmlFor="bookingContact"
              className="mb-1.5 block text-sm font-semibold text-foreground"
            >
              Phone number or email
            </label>
            <input
              id="bookingContact"
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="+237677123456 or marie@example.com"
              required
              className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <span className="text-xs text-muted-foreground">{t("demoHint")}</span>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-6 text-sm font-semibold text-white hover:bg-primary-600 sm:w-auto"
          >
            <MagnifyingGlass size={18} weight="bold" />
            <span>{t("lookupCta")}</span>
          </button>
        </div>
      </form>

      {notFound && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {t("notFound")}
        </div>
      )}

      {/* Found Booking Card */}
      {booking && (
        <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <Ticket size={22} weight="duotone" className="text-primary-500" />
              <span className="tabular-nums font-heading text-lg font-extrabold text-foreground">
                {booking.reference}
              </span>
            </div>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-bold capitalize",
                statusBadge(booking.status)
              )}
            >
              {booking.status === "confirmed"
                ? t("statusConfirmed")
                : booking.status === "cancelled"
                ? t("statusCancelled")
                : booking.status}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <div className="text-xs text-muted-foreground">Route</div>
              <div className="font-bold text-foreground">
                {booking.tickets[0]?.routeName ?? "Intercity Bus"}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Departure</div>
              <div className="tabular-nums font-bold text-foreground">
                {booking.tickets[0]?.departureAt
                  ? `${formatDate(booking.tickets[0].departureAt, locale)} · ${formatTime(booking.tickets[0].departureAt, locale)}`
                  : formatDate(booking.createdAt, locale)}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Passenger & Seats</div>
              <div className="font-bold text-foreground">
                {booking.customer
                  ? `${booking.customer.firstName} ${booking.customer.lastName}`
                  : booking.tickets[0]?.passengerName}{" "}
                · Seats {booking.tickets.map((tk) => tk.seatNumber).join(", ")}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Total</div>
              <div className="tabular-nums font-bold text-primary-600 dark:text-primary-400">
                {formatXAF(booking.totalMinor, locale)}
              </div>
            </div>
          </div>

          {(booking.status === "confirmed" || booking.status === "pending") && (
            <div className="mt-4 border-t border-border pt-4">
              <label
                htmlFor="cancelReason"
                className="mb-1 block text-xs font-semibold text-muted-foreground"
              >
                Cancellation reason (optional)
              </label>
              <input
                id="cancelReason"
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Change of travel plans"
                className="min-h-[42px] w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary-500"
              />
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2.5 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => handleViewTicket(booking)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-semibold text-white hover:bg-primary-600"
            >
              <QrCode size={16} weight="bold" />
              {t("viewTicket")}
            </button>

            {(booking.status === "confirmed" || booking.status === "pending") && (
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancel}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
              >
                <XCircle size={16} />
                {t("cancel")}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Recent Bookings from Session */}
      {savedBookings.length > 0 && (
        <section id="recent" className="mt-10">
          <h2 className="font-heading text-lg font-bold text-foreground">
            Your recent bookings
          </h2>
          <div className="mt-3 space-y-3">
            {savedBookings.map((b) => (
              <div
                key={b.reference}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4"
              >
                <div>
                  <div className="tabular-nums text-sm font-bold text-foreground">
                    {b.reference} · {b.tickets[0]?.routeName ?? "Intercity Bus"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {b.tickets[0]?.departureAt
                      ? `${formatDate(b.tickets[0].departureAt, locale)} · ${formatTime(b.tickets[0].departureAt, locale)}`
                      : formatDate(b.createdAt, locale)}{" "}
                    · Seats {b.tickets.map((tk) => tk.seatNumber).join(", ")}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleViewTicket(b)}
                  className="min-h-[40px] rounded-xl border border-border px-3.5 text-xs font-semibold text-primary-600 hover:bg-primary-50 dark:text-primary-400"
                >
                  {t("viewTicket")}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
