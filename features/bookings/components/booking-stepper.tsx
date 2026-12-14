"use client";

import { useTranslations } from "next-intl";
import { Check } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

interface BookingStepperProps {
  /** 1 Trip · 2 Seats · 3 Checkout · 4 Ticket */
  currentStep: 1 | 2 | 3 | 4;
}

export function BookingStepper({ currentStep }: BookingStepperProps) {
  const t = useTranslations("checkout");

  const steps = [
    { num: 1 as const, label: t("stepTrip") },
    { num: 2 as const, label: t("stepSeats") },
    { num: 3 as const, label: t("stepCheckout") },
    { num: 4 as const, label: t("stepTicket") },
  ];

  return (
    <nav aria-label="Booking progress" className="no-print mb-6">
      <ol className="flex items-center justify-between gap-1 sm:gap-2">
        {steps.map((step, idx) => {
          const isCompleted = step.num < currentStep;
          const isCurrent = step.num === currentStep;
          return (
            <li
              key={step.num}
              className="flex flex-1 items-center gap-1.5 sm:gap-2"
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-medium transition-colors",
                    isCompleted
                      ? "bg-emerald-600 text-white"
                      : isCurrent
                        ? "bg-primary-500 text-white shadow-xs"
                        : "border border-border bg-muted text-muted-foreground"
                  )}
                >
                  {isCompleted ? <Check size={14} weight="bold" /> : step.num}
                </span>
                <span
                  className={cn(
                    "hidden text-xs font-medium sm:inline",
                    isCurrent
                      ? "text-foreground"
                      : isCompleted
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-muted-foreground"
                  )}
                >
                  {step.label}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div
                  className={cn(
                    "h-[2px] flex-1 rounded-full",
                    isCompleted ? "bg-emerald-500" : "bg-border"
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
