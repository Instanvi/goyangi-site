"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { WarningCircle } from "@phosphor-icons/react";
import { getCancellationQuote } from "@/features/bookings/api/bookings.service";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import type { OnlineTicket } from "@/lib/types";
import { cn, formatXAF } from "@/lib/utils";

interface CancelBookingDialogProps {
  reference: string;
  contact: string;
  /** Seats of a single booking. Itineraries are cancelled as a whole. */
  tickets?: OnlineTicket[];
  cancelling: boolean;
  onConfirm: (input: { reason: string; ticketIds?: string[] }) => void;
  onClose: () => void;
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("tabular-nums text-foreground", strong && "font-medium")}>{value}</dd>
    </div>
  );
}

function Blocked({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
    >
      <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

/** Shows what comes back to the passenger before anything is cancelled. */
export function CancelBookingDialog({
  reference,
  contact,
  tickets,
  cancelling,
  onConfirm,
  onClose,
}: CancelBookingDialogProps) {
  const t = useTranslations("manage");
  const locale = useLocale();
  const active = (tickets ?? []).filter((tk) =>
    ["valid", "checked_in", "used"].includes(tk.status)
  );
  const open = active.filter((tk) => tk.status === "valid");
  const [selected, setSelected] = useState<string[]>(() => open.map((tk) => tk.id));
  const [reason, setReason] = useState("");

  const noSeats = Boolean(tickets) && open.length === 0;
  const nothingSelected = Boolean(tickets) && selected.length === 0;
  const ticketIds =
    tickets && selected.length < active.length ? [...selected].sort() : undefined;

  const quote = useQuery({
    queryKey: ["cancellation-quote", reference, contact, ticketIds ?? null],
    queryFn: () => getCancellationQuote(reference, contact, ticketIds),
    enabled: !nothingSelected,
    placeholderData: keepPreviousData,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !cancelling) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cancelling, onClose]);

  const data = quote.data;
  const blockedKey = `cancelBlocked.${data?.blockedReason ?? "default"}`;
  const blockedMessage =
    data && !data.canCancel
      ? t.has(blockedKey)
        ? t(blockedKey)
        : (data.blockedMessage ?? t("cancelBlocked.default"))
      : null;
  const ready = !nothingSelected && quote.isSuccess && !quote.isPlaceholderData && data?.canCancel;

  const toggle = (id: string, on: boolean) =>
    setSelected((current) => (on ? [...current, id] : current.filter((x) => x !== id)));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-booking-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={cancelling ? undefined : onClose}
        className="fixed inset-0 bg-black/45"
      />
      <div className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl">
        <h2
          id="cancel-booking-title"
          className="font-heading text-lg font-medium text-foreground"
        >
          {t("cancelDialogTitle", { reference })}
        </h2>

        {active.length > 1 && !noSeats ? (
          <fieldset className="mt-4 space-y-2">
            <legend className="mb-2 text-sm font-medium text-foreground">
              {t("cancelSeatsLabel")}
            </legend>
            {active.map((tk) => {
              const locked = tk.status !== "valid";
              const id = `cancel-seat-${tk.id}`;
              return (
                <div
                  key={tk.id}
                  className="flex min-h-[44px] items-center gap-3 rounded-lg border border-border px-3 py-2"
                >
                  <Checkbox
                    id={id}
                    aria-labelledby={`${id}-label`}
                    checked={selected.includes(tk.id)}
                    disabled={locked || cancelling}
                    onCheckedChange={(v) => toggle(tk.id, v === true)}
                  />
                  <Label id={`${id}-label`} htmlFor={id} className="flex-1 cursor-pointer text-sm font-normal">
                    <span className="font-medium text-foreground">
                      {t("seatNumber", { seat: tk.seatNumber })}
                    </span>
                    <span className="ml-2 text-muted-foreground">
                      {locked ? t("cancelSeatLocked") : tk.passengerName}
                    </span>
                  </Label>
                </div>
              );
            })}
          </fieldset>
        ) : null}

        <div className="mt-4 text-sm" aria-live="polite">
          {noSeats ? (
            <Blocked message={t("cancelBlocked.no_tickets")} />
          ) : nothingSelected ? (
            <p className="text-muted-foreground">{t("cancelPickSeat")}</p>
          ) : quote.isPending ? (
            <Spinner />
          ) : quote.isError ? (
            <Blocked message={quote.error.message} />
          ) : blockedMessage ? (
            <Blocked message={blockedMessage} />
          ) : data ? (
            <div className={cn(quote.isPlaceholderData && "opacity-50")}>
              <dl className="space-y-2">
                <Row
                  label={t("cancelRefund")}
                  value={formatXAF(data.refundMinor, locale)}
                  strong
                />
                {data.feeMinor > 0 ? (
                  <Row label={t("cancelFee")} value={formatXAF(data.feeMinor, locale)} />
                ) : null}
                {data.serviceFeeMinor > 0 ? (
                  <Row
                    label={t("cancelServiceFee")}
                    value={formatXAF(data.serviceFeeMinor, locale)}
                  />
                ) : null}
                {data.changeFeeMinor > 0 ? (
                  <Row
                    label={t("cancelChangeFee")}
                    value={formatXAF(data.changeFeeMinor, locale)}
                  />
                ) : null}
              </dl>
              <p className="mt-3 text-muted-foreground">
                {data.refundMinor > 0 ? t("cancelRefundNote") : t("cancelNoRefundNote")}
              </p>
            </div>
          ) : null}
        </div>

        {!noSeats && !blockedMessage ? (
          <div className="mt-4 space-y-1.5">
            <Label htmlFor="cancelReason" className="text-xs text-muted-foreground">
              {t("cancelReasonLabel")}
            </Label>
            <Textarea
              id="cancelReason"
              rows={3}
              value={reason}
              maxLength={300}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t("cancelReasonPlaceholder")}
              className="min-h-[84px] px-3 py-2 text-sm"
            />
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
          <Button
            type="button"
            variant="destructive"
            disabled={!ready || cancelling}
            loading={cancelling}
            onClick={() => onConfirm({ reason: reason.trim(), ticketIds })}
            className="min-h-[44px] flex-1"
          >
            {ticketIds && selected.length > 0
              ? t("cancelSeatsConfirm", { count: selected.length })
              : t("cancelDialogConfirm")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={cancelling}
            onClick={onClose}
            className="min-h-[44px] flex-1"
          >
            {t("cancelDialogKeep")}
          </Button>
        </div>
      </div>
    </div>
  );
}
