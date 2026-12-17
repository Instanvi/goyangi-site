"use client";

import { useTranslations } from "next-intl";
import { Check, CircleNotch } from "@phosphor-icons/react";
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

type PaymentProgressProps = {
  phase: PaymentProgressPhase;
  /** Reserve flow uses reservation-complete copy on the last step. */
  reserveMode?: boolean;
  failureReason?: string | null;
  className?: string;
};

export function PaymentProgress({
  phase,
  reserveMode = false,
  failureReason,
  className,
}: PaymentProgressProps) {
  const t = useTranslations("checkout");
  if (phase === "idle") return null;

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
    <div
      role="status"
      aria-live="polite"
      className={cn("rounded-md border border-border p-4", className)}
    >
      <p className="text-sm font-medium text-black">
        {failed
          ? t("progressFailed")
          : phase === "complete"
            ? labels.complete
            : t("progressTitle")}
      </p>
      {failed && failureReason ? (
        <p className="mt-1 text-sm font-normal text-black">{failureReason}</p>
      ) : null}

      <ol className="mt-4 space-y-2.5">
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
