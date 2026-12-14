"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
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
} from "@/features/bookings/api/bookings.service";
import {
  cancelItinerary,
  lookupItinerary,
} from "@/features/itineraries/api/itineraries.service";
import type { ItineraryDetail } from "@/features/itineraries/types";
import { useBookingStore } from "@/store/booking";
import type { OnlineBookingDetail } from "@/lib/types";
import { cn, formatDate, formatTime, formatXAF, isValidEmail, isValidPhone } from "@/lib/utils";

const lookupSchema = z.object({
  reference: z.string().trim().min(4, "Enter a booking or itinerary reference"),
  contact: z
    .string()
    .trim()
    .min(5, "Enter a phone number or email")
    .refine(
      (v) => isValidPhone(v) || isValidEmail(v),
      "Enter a valid phone number or email"
    ),
});

type LookupValues = z.infer<typeof lookupSchema>;

async function lookupByRef(reference: string, contact: string) {
  if (reference.startsWith("IT-")) {
    const found = await lookupItinerary(reference, contact);
    return { kind: "itinerary" as const, found };
  }
  const found = await lookupOnlineBooking(reference, contact);
  return { kind: "booking" as const, found };
}

export default function ManageBookingPage() {
  const t = useTranslations("manage");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    savedBookings,
    setLatestBookingResponse,
    upsertSavedBooking,
  } = useBookingStore();

  const urlRef = (searchParams.get("ref") ?? "").trim().toUpperCase();
  const urlContact = (searchParams.get("contact") ?? "").trim();

  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [booking, setBooking] = useState<OnlineBookingDetail | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryDetail | null>(null);
  const [notFound, setNotFound] = useState<string | null>(null);

  const form = useForm<LookupValues>({
    resolver: zodResolver(lookupSchema),
    defaultValues: {
      reference: urlRef,
      contact: urlContact,
    },
  });

  const autoLookupEnabled =
    urlRef.length >= 4 &&
    urlContact.length >= 5 &&
    (isValidPhone(urlContact) || isValidEmail(urlContact));

  const autoLookup = useQuery({
    queryKey: ["manage-lookup", urlRef, urlContact],
    queryFn: () => lookupByRef(urlRef, urlContact),
    enabled: autoLookupEnabled,
    retry: false,
    staleTime: 30_000,
  });

  const resolvedBooking =
    booking ??
    (autoLookup.data?.kind === "booking" ? autoLookup.data.found : null);
  const resolvedItinerary =
    itinerary ??
    (autoLookup.data?.kind === "itinerary" ? autoLookup.data.found : null);

  const loading = form.formState.isSubmitting || autoLookup.isFetching;

  const onLookup = form.handleSubmit(async (values) => {
    setNotFound(null);
    setBooking(null);
    setItinerary(null);
    try {
      const result = await lookupByRef(
        values.reference.trim().toUpperCase(),
        values.contact.trim()
      );
      if (!result.found) {
        setNotFound(t("notFound"));
        return;
      }
      if (result.kind === "itinerary") {
        setItinerary(result.found);
      } else {
        setBooking(result.found);
      }
    } catch (err) {
      setNotFound(err instanceof Error ? err.message : t("notFound"));
    }
  });

  const handleCancel = async () => {
    if (!resolvedBooking && !resolvedItinerary) return;
    setCancelling(true);
    try {
      if (resolvedItinerary) {
        const contactValue = form.getValues("contact").trim();
        const updated = await cancelItinerary(resolvedItinerary.reference, {
          contact: contactValue,
          reason: cancelReason.trim() || "Customer requested cancellation",
        });
        setItinerary(updated);
        toast.info(t("cancelConfirm"));
        return;
      }
      if (!resolvedBooking) return;
      const contactValue =
        form.getValues("contact").trim() ||
        resolvedBooking.customer?.phone ||
        resolvedBooking.customer?.email ||
        "";
      const updated =
        (await cancelOnlineBooking(resolvedBooking.reference, {
          contact: contactValue,
          reason: cancelReason.trim() || "Customer requested cancellation",
        })) ?? {
          ...resolvedBooking,
          status: "cancelled" as const,
          cancelledAt: new Date().toISOString(),
          cancelReason: cancelReason.trim() || "Customer requested cancellation",
          tickets: resolvedBooking.tickets.map((tk) => ({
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

      <form
        onSubmit={onLookup}
        className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6"
        noValidate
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
              {...form.register("reference")}
              placeholder="e.g. BK-XXXXXX"
              className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base uppercase text-foreground outline-none focus:border-primary-500"
            />
            {form.formState.errors.reference && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {form.formState.errors.reference.message}
              </p>
            )}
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
              {...form.register("contact")}
              placeholder="+237677123456 or marie@example.com"
              className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground outline-none focus:border-primary-500"
            />
            {form.formState.errors.contact && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {form.formState.errors.contact.message}
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-6 text-sm font-semibold text-white hover:bg-primary-600 sm:w-auto disabled:opacity-60"
          >
            <MagnifyingGlass size={18} weight="bold" />
            <span>{t("lookupCta")}</span>
          </button>
        </div>
      </form>

      {notFound && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {notFound}
        </div>
      )}

      {resolvedItinerary && (
        <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <Ticket size={22} weight="duotone" className="text-primary-500" />
              <span className="tabular-nums font-heading text-lg font-extrabold text-foreground">
                {resolvedItinerary.reference}
              </span>
            </div>
            <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-bold capitalize text-primary-700">
              {resolvedItinerary.status}
            </span>
          </div>
          {resolvedItinerary.transfer ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Transfer {resolvedItinerary.transfer.layoverMinutes} min at{" "}
              {resolvedItinerary.transfer.hub.city ||
                resolvedItinerary.transfer.hub.name}
            </p>
          ) : null}
          <div className="mt-4 space-y-3">
            {resolvedItinerary.legs.map((leg) => (
              <div
                key={leg.bookingId}
                className="rounded-xl border border-border/70 bg-muted/30 p-3 text-sm"
              >
                <div className="font-semibold text-foreground">
                  Leg {leg.legSequence}: {leg.origin} → {leg.destination}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {leg.operatorName} · {leg.bookingReference} ·{" "}
                  {formatTime(leg.departureAt, locale)}
                </div>
                {leg.qrEnabled &&
                  leg.tickets.map((tk) =>
                    tk.qrCode ? (
                      <div
                        key={tk.id}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-card px-2 py-1 text-xs font-medium"
                      >
                        <QrCode size={14} />
                        Seat {tk.seatNumber}
                      </div>
                    ) : null
                  )}
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <span className="tabular-nums font-bold text-primary-600">
              {formatXAF(resolvedItinerary.totalMinor, locale)}
            </span>
            {(resolvedItinerary.status === "confirmed" ||
              resolvedItinerary.status === "pending") && (
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void handleCancel()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700"
              >
                <XCircle size={14} />
                {t("cancelCta")}
              </button>
            )}
          </div>
        </div>
      )}

      {resolvedBooking && (
        <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <Ticket size={22} weight="duotone" className="text-primary-500" />
              <span className="tabular-nums font-heading text-lg font-extrabold text-foreground">
                {resolvedBooking.reference}
              </span>
            </div>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-bold capitalize",
                statusBadge(resolvedBooking.status)
              )}
            >
              {resolvedBooking.status === "confirmed"
                ? t("statusConfirmed")
                : resolvedBooking.status === "cancelled"
                  ? t("statusCancelled")
                  : resolvedBooking.status}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <div className="text-xs text-muted-foreground">Route</div>
              <div className="font-bold text-foreground">
                {resolvedBooking.tickets[0]?.routeName ?? "Intercity Bus"}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Departure</div>
              <div className="tabular-nums font-bold text-foreground">
                {resolvedBooking.tickets[0]?.departureAt
                  ? `${formatDate(resolvedBooking.tickets[0].departureAt, locale)} · ${formatTime(resolvedBooking.tickets[0].departureAt, locale)}`
                  : formatDate(resolvedBooking.createdAt, locale)}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Passenger & Seats</div>
              <div className="font-bold text-foreground">
                {resolvedBooking.customer
                  ? `${resolvedBooking.customer.firstName} ${resolvedBooking.customer.lastName}`
                  : resolvedBooking.tickets[0]?.passengerName}{" "}
                · Seats{" "}
                {resolvedBooking.tickets.map((tk) => tk.seatNumber).join(", ")}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Total</div>
              <div className="tabular-nums font-bold text-primary-600 dark:text-primary-400">
                {formatXAF(resolvedBooking.totalMinor, locale)}
              </div>
            </div>
          </div>

          {(resolvedBooking.status === "confirmed" ||
            resolvedBooking.status === "pending") && (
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
              onClick={() => handleViewTicket(resolvedBooking)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-semibold text-white hover:bg-primary-600"
            >
              <QrCode size={16} weight="bold" />
              {t("viewTicket")}
            </button>

            {(resolvedBooking.status === "confirmed" ||
              resolvedBooking.status === "pending") && (
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void handleCancel()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
              >
                <XCircle size={16} />
                {t("cancel")}
              </button>
            )}
          </div>
        </div>
      )}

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
