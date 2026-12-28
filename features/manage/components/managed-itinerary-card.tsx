"use client";

import { useLocale, useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { Ticket, XCircle } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import type { ItineraryDetail } from "@/features/itineraries/types";
import {
  ConfirmReservationForm,
  type ConfirmReservationFormProps,
} from "@/features/manage/components/confirm-reservation-form";
import { isCancellable } from "@/features/manage/lib/manage";
import { formatTime, formatXAF } from "@/lib/utils";

export function ManagedItineraryCard({
  itinerary,
  confirm,
  cancelling,
  onCancel,
}: {
  itinerary: ItineraryDetail;
  confirm: ConfirmReservationFormProps;
  cancelling: boolean;
  onCancel: () => void;
}) {
  const t = useTranslations("manage");
  const locale = useLocale();

  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <Ticket size={22} weight="duotone" className="text-primary-500" />
          <span className="tabular-nums font-heading text-lg font-medium text-foreground">
            {itinerary.reference}
          </span>
        </div>
        <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium capitalize text-primary-700">
          {itinerary.status}
        </span>
      </div>
      {itinerary.transfer ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {t("transferAt", {
            minutes: itinerary.transfer.layoverMinutes,
            city: itinerary.transfer.hub.city || itinerary.transfer.hub.name,
          })}
        </p>
      ) : null}
      <div className="mt-4 space-y-3">
        {itinerary.legs.map((leg) => (
          <div
            key={leg.bookingId}
            className="rounded-xl border border-border/70 bg-muted/30 p-3 text-sm"
          >
            <div className="font-medium text-foreground">
              {t("busNumber", { number: leg.legSequence })}: {leg.origin} →{" "}
              {leg.destination}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {leg.operatorName} · {leg.bookingReference} ·{" "}
              {formatTime(leg.departureAt, locale)}
            </div>
            {leg.tickets[0]?.boarding ? (
              <div className="mt-1 text-xs font-medium text-foreground">
                {t("boardAt", { station: leg.tickets[0].boarding.name })}
              </div>
            ) : null}
            {leg.qrEnabled &&
              leg.tickets.map((tk) =>
                tk.qrCode ? (
                  <div
                    key={tk.id}
                    className="mr-2 mt-3 inline-flex flex-col items-center gap-1.5 rounded-lg border border-border bg-white p-3 text-xs font-medium text-neutral-800"
                  >
                    <QRCodeSVG value={tk.qrCode} size={128} level="M" />
                    <span>
                      {tk.passengerName} · {tk.seatNumber}
                    </span>
                    <span className="tabular-nums text-[11px]">{tk.qrCode}</span>
                  </div>
                ) : null
              )}
          </div>
        ))}
      </div>
      {itinerary.status === "pending" && itinerary.mode === "reserve" ? (
        <ConfirmReservationForm {...confirm} />
      ) : null}
      <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
        <span className="tabular-nums font-medium text-primary-600">
          {formatXAF(itinerary.totalMinor, locale)}
        </span>
        {isCancellable(itinerary.status) && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={cancelling}
            loading={cancelling}
            onClick={onCancel}
          >
            <XCircle size={14} />
            {t("cancel")}
          </Button>
        )}
      </div>
    </div>
  );
}
