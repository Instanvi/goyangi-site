"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { CountdownPill } from "@/components/checkout/CountdownPill";
import type { PaymentProvider } from "@/lib/types";
import { cn } from "@/lib/utils";

export type PaymentProgressPhase =
  | "idle"
  | "creating"
  | "created"
  | "initializing"
  | "awaiting"
  | "paid"
  | "failed"
  | "complete";

function isBusyPhase(phase: PaymentProgressPhase) {
  return (
    phase === "creating" ||
    phase === "created" ||
    phase === "initializing" ||
    phase === "awaiting" ||
    phase === "paid"
  );
}

type StatusCopy = {
  title: string;
  detail: string | null;
};

function usePaymentStatusCopy(input: {
  phase: PaymentProgressPhase;
  reserveMode?: boolean;
  failureReason?: string | null;
  paymentPhone?: string | null;
  paymentProvider?: PaymentProvider | null;
}): StatusCopy {
  const t = useTranslations("checkout");
  const { phase, reserveMode = false, failureReason, paymentPhone, paymentProvider } =
    input;

  switch (phase) {
    case "creating":
    case "created":
    case "initializing":
      return {
        title: t("progressProcessing"),
        detail: t("progressProcessingDetail"),
      };
    case "awaiting":
      if (paymentProvider === "flutterwave" && !paymentPhone) {
        return {
          title: t("progressCardTitle"),
          detail: t("progressCardDetail"),
        };
      }
      return {
        title: t("progressApproveTitle"),
        detail: paymentPhone
          ? t("progressApproveWithPhone", {
              phone: paymentPhone,
              provider: t(
                paymentProvider === "orange_money" ? "orangeMoney" : "mtnMomo"
              ),
            })
          : t("progressApproveDetail"),
      };
    case "paid":
      return {
        title: t("progressSettled"),
        detail: t("progressConfirmingDetail"),
      };
    case "complete":
      return {
        title: reserveMode
          ? t("progressReservationActive")
          : t("progressConfirmed"),
        detail: reserveMode
          ? t("progressReservationDetail")
          : t("progressConfirmedDetail"),
      };
    case "failed":
      return {
        title: t("progressFailed"),
        detail: failureReason || t("progressFailedDetail"),
      };
    default:
      return { title: t("progressTitle"), detail: null };
  }
}

type PaymentStatusVisualProps = {
  phase: PaymentProgressPhase;
  reserveMode?: boolean;
  failureReason?: string | null;
  paymentPhone?: string | null;
  paymentProvider?: PaymentProvider | null;
  className?: string;
  compact?: boolean;
};

function PaymentStatusVisual({
  phase,
  reserveMode = false,
  failureReason,
  paymentPhone,
  paymentProvider,
  className,
  compact = false,
}: PaymentStatusVisualProps) {
  const { title, detail } = usePaymentStatusCopy({
    phase,
    reserveMode,
    failureReason,
    paymentPhone,
    paymentProvider,
  });
  const failed = phase === "failed";
  const complete = phase === "complete";
  const busy = isBusyPhase(phase);

  return (
    <div
      className={cn(
        "flex flex-col items-center text-center",
        compact ? "gap-3" : "gap-4",
        className
      )}
    >
      <div
        className={cn(
          "inline-flex items-center justify-center rounded-full",
          compact ? "size-12" : "size-16",
          failed
            ? "bg-red-50 text-red-600"
            : complete
              ? "bg-emerald-50 text-emerald-600"
              : "bg-neutral-100 text-black"
        )}
        aria-hidden="true"
      >
        {busy ? (
          <Spinner
            size={compact ? "md" : "lg"}
            variant="muted"
            className="text-black"
          />
        ) : complete ? (
          <Check size={compact ? 24 : 32} weight="bold" />
        ) : (
          <X size={compact ? 24 : 32} weight="bold" />
        )}
      </div>

      <div className="w-full space-y-1.5">
        <p
          id="payment-progress-title"
          className={cn(
            "font-medium text-foreground",
            compact ? "text-base" : "text-lg"
          )}
        >
          {title}
        </p>
        {detail ? (
          <p className="text-sm font-normal leading-relaxed text-muted-foreground">
            {detail}
          </p>
        ) : null}
      </div>
    </div>
  );
}

type PaymentProgressProps = {
  phase: PaymentProgressPhase;
  reserveMode?: boolean;
  failureReason?: string | null;
  paymentPhone?: string | null;
  paymentProvider?: PaymentProvider | null;
  className?: string;
};

/** Inline status card (ticket / pending pages). Hidden when idle or complete. */
export function PaymentProgress({
  phase,
  reserveMode = false,
  failureReason,
  paymentPhone,
  paymentProvider,
  className,
}: PaymentProgressProps) {
  if (phase === "idle" || phase === "complete") return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "rounded-2xl border border-border bg-background px-5 py-6",
        className
      )}
    >
      <PaymentStatusVisual
        phase={phase}
        reserveMode={reserveMode}
        failureReason={failureReason}
        paymentPhone={paymentPhone}
        paymentProvider={paymentProvider}
        compact
      />
    </div>
  );
}

type PaymentProgressDialogProps = {
  phase: PaymentProgressPhase;
  reserveMode?: boolean;
  failureReason?: string | null;
  paymentPhone?: string | null;
  paymentProvider?: PaymentProvider | null;
  onDismiss?: () => void;
  onRetry?: () => void;
  onSearchAgain?: () => void;
  /** End of the payment window. */
  expiresAt?: string | null;
  /** Drops the pending request so the passenger can pay another way. */
  onChangePayment?: () => Promise<void>;
};

/** Stripe-style focused payment status modal for checkout. */
export function PaymentProgressDialog({
  phase,
  reserveMode = false,
  failureReason,
  paymentPhone,
  paymentProvider,
  onDismiss,
  onRetry,
  onSearchAgain,
  expiresAt,
  onChangePayment,
}: PaymentProgressDialogProps) {
  const t = useTranslations("checkout");
  const [confirmingChange, setConfirmingChange] = useState(false);
  const [changing, setChanging] = useState(false);
  const [prevPhase, setPrevPhase] = useState(phase);
  if (phase !== prevPhase) {
    setPrevPhase(phase);
    if (phase !== "awaiting") setConfirmingChange(false);
  }
  if (phase === "idle") return null;

  const failed = phase === "failed";
  const complete = phase === "complete";
  const busy = isBusyPhase(phase);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      role="presentation"
      onClick={failed ? onDismiss : undefined}
    >
      <div className="fixed inset-0 bg-black/45 backdrop-blur-xs" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="payment-progress-title"
        aria-busy={busy}
        className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card px-6 py-8 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {failed ? (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t("dismissBanner")}
            className="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-black"
          >
            <X size={16} weight="bold" aria-hidden="true" />
          </button>
        ) : null}

        <PaymentStatusVisual
          phase={phase}
          reserveMode={reserveMode}
          failureReason={failureReason}
          paymentPhone={paymentPhone}
          paymentProvider={paymentProvider}
        />

        {failed ? (
          <div className="mt-6 flex flex-col gap-2">
            {onRetry ? (
              <Button
                type="button"
                className="h-11 w-full rounded-lg bg-primary-500 font-medium text-white hover:bg-primary-600"
                onClick={onRetry}
              >
                {t("progressRetry")}
              </Button>
            ) : null}
            {onSearchAgain ? (
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full rounded-lg font-medium text-black"
                onClick={onSearchAgain}
              >
                {t("findAnotherTrip")}
              </Button>
            ) : null}
          </div>
        ) : null}

        {phase === "awaiting" && expiresAt ? (
          <div className="mt-4 text-center">
            <CountdownPill
              expiresAt={expiresAt}
              label={(time) => t("progressTimeLeft", { time })}
              expiredLabel={t("progressTimeOver")}
              className="rounded-full px-3 py-1 text-sm"
            />
          </div>
        ) : null}

        {phase === "awaiting" && onChangePayment ? (
          confirmingChange ? (
            <div className="mt-6 space-y-3">
              <p className="text-center text-sm font-medium text-foreground">
                {t("changeNumberHint")}
              </p>
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  className="h-11 w-full rounded-lg"
                  loading={changing}
                  onClick={() => {
                    setChanging(true);
                    void onChangePayment().finally(() => {
                      setChanging(false);
                      setConfirmingChange(false);
                    });
                  }}
                >
                  {t("changeNumberConfirm")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full rounded-lg"
                  disabled={changing}
                  onClick={() => setConfirmingChange(false)}
                >
                  {t("changeNumberKeep")}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              className="mt-6 h-11 w-full rounded-lg"
              onClick={() => setConfirmingChange(true)}
            >
              {t("changeNumber")}
            </Button>
          )
        ) : null}

        {busy ? (
          <p className="mt-6 text-center text-xs font-normal text-neutral-500">
            {t("progressStayOnPage")}
          </p>
        ) : null}

        {complete ? (
          <p className="mt-6 text-center text-xs font-normal text-neutral-500">
            {t("progressRedirecting")}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** Map booking + payment poll data into a progress phase. */
export function resolvePaymentProgressPhase(input: {
  submitting?: boolean;
  submitPhase?: PaymentProgressPhase;
  bookingStatus?: string | null;
  paymentStatus?: string | null;
  reservationActive?: boolean;
  reserveMode?: boolean;
}): PaymentProgressPhase {
  if (input.submitPhase && input.submitPhase !== "idle") {
    return input.submitPhase;
  }
  if (input.submitting) return "creating";

  const payment = input.paymentStatus ?? null;
  const booking = input.bookingStatus ?? null;
  const reserveActive = Boolean(input.reservationActive);

  if (payment === "failed") return "failed";
  // The window closed before the payment was approved.
  if (payment !== "paid" && (booking === "expired" || booking === "cancelled")) {
    return "failed";
  }
  if (input.reserveMode) {
    if (reserveActive || booking === "confirmed") return "complete";
    if (payment === "paid") return "paid";
    if (payment === "pending") return "awaiting";
    if (booking === "pending") return "created";
    return "idle";
  }

  if (booking === "confirmed") return "complete";
  if (payment === "paid") return "paid";
  if (payment === "pending") return "awaiting";
  if (booking === "pending") return "created";
  return "idle";
}
