"use client";

import { useLocale, useTranslations } from "next-intl";
import { QrCode, Ticket, XCircle } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BookingKindBadge } from "@/features/bookings/components/booking-kind-badge";
import { resolveBookingKind } from "@/features/bookings/lib/kind";
import { rideName } from "@/features/bookings/lib/ride";
import {
  ConfirmReservationForm,
  type ConfirmReservationFormProps,
} from "@/features/manage/components/confirm-reservation-form";
import {
  bookingStatusKey,
  dateTime,
  hasUsableTicket,
  isCancellable,
  seatList,
  statusBadgeClass,
} from "@/features/manage/lib/manage";
import type { OnlineBookingDetail } from "@/lib/types";
import { cn, formatDate, formatXAF } from "@/lib/utils";

function Detail({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={cn("font-medium text-foreground", className)}>{value}</div>
    </div>
  );
}

export function ManagedBookingCard({
  booking,
  confirm,
  cancelReason,
  onCancelReasonChange,
  cancelling,
  onCancel,
  onViewTicket,
}: {
  booking: OnlineBookingDetail;
  confirm: ConfirmReservationFormProps;
  cancelReason: string;
  onCancelReasonChange: (reason: string) => void;
  cancelling: boolean;
  onCancel: () => void;
  onViewTicket: () => void;
}) {
  const t = useTranslations("manage");
  const locale = useLocale();
  const kind = resolveBookingKind(booking);
  const statusKey = bookingStatusKey(booking);
  const firstTicket = booking.tickets[0];
  const departureAt = firstTicket?.boarding?.at ?? firstTicket?.departureAt;
  const passenger = booking.customer
    ? `${booking.customer.firstName} ${booking.customer.lastName}`
    : firstTicket?.passengerName ?? "";
  const cancellable = isCancellable(booking.status);

  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Ticket size={22} weight="duotone" className="text-primary-500" />
          <span className="tabular-nums font-heading text-lg font-medium text-foreground">
            {booking.reference}
          </span>
          <BookingKindBadge
            kind={kind}
            label={kind === "reservation" ? t("kindReservation") : t("kindBooking")}
          />
        </div>
        <span
          className={cn(
            "rounded-full px-3 py-1 text-xs font-medium",
            statusBadgeClass(booking.status)
          )}
        >
          {statusKey ? t(statusKey) : booking.status}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <Detail
          label={t("routeLabel")}
          value={rideName(firstTicket) ?? t("intercityBus")}
        />
        <Detail
          label={t("departureLabel")}
          value={
            departureAt
              ? dateTime(departureAt, locale)
              : formatDate(booking.createdAt, locale)
          }
          className="tabular-nums"
        />
        <Detail
          label={t("passengerSeatsLabel")}
          value={`${passenger} · ${t("verifySeats", { seats: seatList(booking) })}`}
        />
        <Detail
          label={t("totalLabel")}
          value={formatXAF(booking.totalMinor, locale)}
          className="tabular-nums text-primary-600 dark:text-primary-400"
        />
      </div>

      {booking.reservationActive ? <ConfirmReservationForm {...confirm} /> : null}

      {cancellable && (
        <div className="mt-4 space-y-1.5 border-t border-border pt-4">
          <Label htmlFor="cancelReason" className="text-xs text-muted-foreground">
            {t("cancelReasonLabel")}
          </Label>
          <Input
            id="cancelReason"
            type="text"
            value={cancelReason}
            onChange={(e) => onCancelReasonChange(e.target.value)}
            placeholder={t("cancelReasonPlaceholder")}
            className="min-h-[42px] text-sm"
          />
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2.5 border-t border-border pt-4 empty:hidden">
        {hasUsableTicket(booking) && (
          <Button type="button" onClick={onViewTicket} className="min-h-[44px]">
            <QrCode size={16} weight="bold" />
            {t("viewTicket")}
          </Button>
        )}
        {cancellable && (
          <Button
            type="button"
            variant="destructive"
            disabled={cancelling}
            loading={cancelling}
            onClick={onCancel}
            className="min-h-[44px]"
          >
            <XCircle size={16} />
            {t("cancel")}
          </Button>
        )}
      </div>
    </div>
  );
}

export function RecentBookings({
  bookings,
  onViewTicket,
}: {
  bookings: OnlineBookingDetail[];
  onViewTicket: (booking: OnlineBookingDetail) => void;
}) {
  const t = useTranslations("manage");
  const locale = useLocale();

  return (
    <section id="recent" className="mt-10">
      <h2 className="font-heading text-lg font-medium text-foreground">
        {t("recentTitle")}
      </h2>
      <div className="mt-3 space-y-3">
        {bookings.map((booking) => {
          const firstTicket = booking.tickets[0];
          return (
            <div
              key={booking.reference}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4"
            >
              <div>
                <div className="tabular-nums text-sm font-medium text-foreground">
                  {booking.reference} · {rideName(firstTicket) ?? t("intercityBus")}
                </div>
                <div className="text-xs text-muted-foreground">
                  {firstTicket?.departureAt
                    ? dateTime(firstTicket.departureAt, locale)
                    : formatDate(booking.createdAt, locale)}{" "}
                  · {t("verifySeats", { seats: seatList(booking) })}
                </div>
              </div>
              {hasUsableTicket(booking) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onViewTicket(booking)}
                >
                  {t("viewTicket")}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
