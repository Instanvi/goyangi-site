"use client";

import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { getCancellationQuote } from "@/features/bookings/api/bookings.service";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatXAF } from "@/lib/utils";

interface CancelBookingDialogProps {
  reference: string;
  contact: string;
  cancelling: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Shows what comes back to the passenger before anything is cancelled. */
export function CancelBookingDialog({
  reference,
  contact,
  cancelling,
  onConfirm,
  onClose,
}: CancelBookingDialogProps) {
  const t = useTranslations("manage");
  const locale = useLocale();
  const quote = useQuery({
    queryKey: ["cancellation-quote", reference, contact],
    queryFn: () => getCancellationQuote(reference, contact),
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
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
        <h2
          id="cancel-booking-title"
          className="font-heading text-lg font-medium text-foreground"
        >
          {t("cancelDialogTitle", { reference })}
        </h2>

        <div className="mt-4 text-sm" aria-live="polite">
          {quote.isPending ? (
            <Spinner />
          ) : quote.isError ? (
            <p className="text-red-700 dark:text-red-300">
              {quote.error.message}
            </p>
          ) : (
            <dl className="space-y-2">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{t("cancelRefund")}</dt>
                <dd className="tabular-nums font-medium text-foreground">
                  {formatXAF(quote.data.refundMinor, locale)}
                </dd>
              </div>
              {quote.data.feeMinor > 0 ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{t("cancelFee")}</dt>
                  <dd className="tabular-nums text-foreground">
                    {formatXAF(quote.data.feeMinor, locale)}
                  </dd>
                </div>
              ) : null}
              <p className="pt-1 text-muted-foreground">
                {quote.data.refundMinor > 0
                  ? t("cancelRefundNote")
                  : t("cancelNoRefundNote")}
              </p>
            </dl>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
          <Button
            type="button"
            variant="destructive"
            disabled={!quote.isSuccess || cancelling}
            loading={cancelling}
            onClick={onConfirm}
            className="min-h-[44px] flex-1"
          >
            {t("cancelDialogConfirm")}
          </Button>
          <Button
            type="button"
            variant="outline"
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
