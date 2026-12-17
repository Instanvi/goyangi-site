"use client";

import { useTranslations } from "next-intl";
import { Check, CircleNotch, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type PaymentProgressStepId =
  | "created"
  | "initializing"
  | "awaiting"
  | "settled"
  | "complete";

export type PaymentProgressPhase =
  | "idle"
  | "creating"
  | "created"
  | "initializing"
  | "awaiting"
  | "paid"
  | "failed"
  | "complete";

const STEP_ORDER: PaymentProgressStepId[] = [
  "created",
  "initializing",
  "awaiting",
  "settled",
  "complete",
];

function phaseToActiveIndex(phase: PaymentProgressPhase): number {
  switch (phase) {
    case "creating":
    case "created":
      return 0;
    case "initializing":
      return 1;
    case "awaiting":
      return 2;
    case "paid":
      return 3;
    case "complete":
      return 4;
    case "failed":
      return 2;
    default:
      return -1;
  }
}

type PaymentProgressBodyProps = {
  phase: PaymentProgressPhase;
  reserveMode?: boolean;
  failureReason?: string | null;
  className?: string;
};

function PaymentProgressBody({
  phase,
  reserveMode = false,
  failureReason,
  className,
}: PaymentProgressBodyProps) {
  const t = useTranslations("checkout");
  const activeIndex = phaseToActiveIndex(phase);
  const failed = phase === "failed";

  const labels: Record<PaymentProgressStepId, string> = {
    created: t("progressCreated"),
    initializing: t("progressInitializing"),
    awaiting: t("progressAwaiting"),
    settled: t("progressSettled"),
    complete: reserveMode
      ? t("progressReservationActive")
      : t("progressConfirmed"),
  };

  return (
    <div className={cn(className)}>
      <p className="text-base font-medium text-black">
        {failed
          ? t("progressFailed")
          : phase === "complete"
            ? labels.complete
            : t("progressTitle")}
      </p>
      {failed && failureReason ? (
        <p className="mt-2 text-sm font-normal text-black">{failureReason}</p>
      ) : null}

      <ol className="mt-5 space-y-2.5">
        {STEP_ORDER.map((stepId, index) => {
          const done = !failed && index < activeIndex;
          const current = !failed && index === activeIndex;
          const isFailedStep = failed && index === activeIndex;

          return (
            <li key={stepId} className="flex items-center gap-2.5">
              <span
                className={cn(
                  "inline-flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px]",
                  done || current
                    ? "border-black bg-black text-white"
                    : isFailedStep
                      ? "border-black bg-neutral-100 text-black"
                      : "border-neutral-300 text-neutral-400"
                )}
              >
                {done ? (
                  <Check size={12} weight="bold" aria-hidden="true" />
                ) : current ? (
                  <CircleNotch
                    size={12}
                    weight="bold"
                    className="animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  "text-sm",
                  done || current || isFailedStep
                    ? "font-medium text-black"
                    : "font-normal text-neutral-400"
                )}
              >
                {labels[stepId]}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Inline progress (ticket / status pages). */
export function PaymentProgress(props: PaymentProgressBodyProps) {
  if (props.phase === "idle") return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "rounded-md border border-border p-4",
        props.className
      )}
    >
      <PaymentProgressBody {...props} className={undefined} />
    </div>
  );
}

type PaymentProgressDialogProps = {
  phase: PaymentProgressPhase;
  reserveMode?: boolean;
  failureReason?: string | null;
  onDismiss?: () => void;
  onRetry?: () => void;
  onSearchAgain?: () => void;
};

/** Modal progress / failure dialog for checkout. */
export function PaymentProgressDialog({
  phase,
  reserveMode = false,
  failureReason,
  onDismiss,
  onRetry,
  onSearchAgain,
}: PaymentProgressDialogProps) {
  const t = useTranslations("checkout");
  if (phase === "idle") return null;

  const failed = phase === "failed";
  const busy =
    phase === "creating" ||
    phase === "created" ||
    phase === "initializing" ||
    phase === "awaiting" ||
    phase === "paid";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="presentation"
      onClick={failed || phase === "complete" ? onDismiss : undefined}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="payment-progress-title"
        className="w-full max-w-md rounded-md border border-border bg-background p-5 shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-1 flex items-start justify-between gap-3">
          <h2
            id="payment-progress-title"
            className="text-base font-medium text-black"
          >
            {failed
              ? t("progressFailed")
              : phase === "complete"
                ? reserveMode
                  ? t("progressReservationActive")
                  : t("progressConfirmed")
                : t("progressTitle")}
          </h2>
          {failed || phase === "complete" ? (
            <button
              type="button"
              onClick={onDismiss}
              aria-label={t("dismissBanner")}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-black hover:bg-neutral-100"
            >
              <X size={16} weight="bold" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <PaymentProgressBody
          phase={phase}
          reserveMode={reserveMode}
          failureReason={failureReason}
          className="[&>p:first-child]:hidden"
        />

        {failed ? (
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            {onRetry ? (
              <Button
                type="button"
                className="h-11 flex-1 rounded-md bg-primary-500 font-medium text-white hover:bg-primary-600"
                onClick={onRetry}
              >
                {t("progressRetry")}
              </Button>
            ) : null}
            {onSearchAgain ? (
              <Button
                type="button"
                variant="outline"
                className="h-11 flex-1 rounded-md font-medium text-black"
                onClick={onSearchAgain}
              >
                {t("findAnotherTrip")}
              </Button>
            ) : null}
          </div>
        ) : null}

        {busy ? (
          <p className="mt-4 text-sm font-normal text-neutral-600">
            {t("progressStayOnPage")}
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
