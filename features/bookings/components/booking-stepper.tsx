"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Check } from "@phosphor-icons/react";
import { useSearchResultsHref } from "@/features/bookings/hooks/use-search-results-href";
import { useBookingStore } from "@/store/booking";
import { cn } from "@/lib/utils";

export type BookingStep = 1 | 2 | 3 | 4 | 5;

interface BookingStepperProps {
  /** 1 Trip · 2 Seats · 3 Passengers · 4 Checkout · 5 Ticket */
  currentStep: BookingStep;
  tripId?: string | null;
  /** When true, use /booking/connection/* routes for steps 2–4 */
  connection?: boolean;
  /** Allow navigating to completed steps (and passengers/checkout when ready). */
  canReachSeats?: boolean;
  canReachPassengers?: boolean;
  canReachCheckout?: boolean;
  canReachTicket?: boolean;
  /** Results URL when the page already knows the trip being booked. */
  searchHref?: string;
}

export function BookingStepper({
  currentStep,
  tripId,
  connection = false,
  canReachSeats = true,
  canReachPassengers = false,
  canReachCheckout = false,
  canReachTicket = false,
  searchHref: searchHrefProp,
}: BookingStepperProps) {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const fallbackSearchHref = useSearchResultsHref();
  const searchHref = searchHrefProp ?? fallbackSearchHref;
  const passengerCount = useBookingStore((s) => s.passengerCount);
  const paxQuery = `?pax=${Math.max(1, passengerCount || 1)}`;

  const base = connection
    ? `/${locale}/booking/connection`
    : tripId
      ? `/${locale}/booking/${tripId}`
      : null;

  const steps: {
    num: BookingStep;
    label: string;
    href: string | null;
    enabled: boolean;
  }[] = [
    {
      num: 1,
      label: t("stepTrip"),
      href: searchHref,
      enabled: true,
    },
    {
      num: 2,
      label: t("stepSeats"),
      href: base ? `${base}/seats${paxQuery}` : null,
      enabled: canReachSeats && Boolean(base),
    },
    {
      num: 3,
      label: t("stepDetails"),
      href: base ? `${base}/passengers` : null,
      enabled: canReachPassengers && Boolean(base),
    },
    {
      num: 4,
      label: t("stepPayment"),
      href: base ? `${base}/checkout` : null,
      enabled: canReachCheckout && Boolean(base),
    },
    {
      num: 5,
      label: t("stepTicket"),
      href:
        !connection && tripId
          ? `/${locale}/booking/${tripId}/ticket`
          : connection
            ? `/${locale}/account`
            : null,
      enabled: canReachTicket,
    },
  ];

  return (
    <nav aria-label={t("progressLabel")} className="no-print mb-6">
      <p className="mb-2 text-sm font-medium text-foreground sm:hidden">
        {t("stepOf", {
          current: currentStep,
          total: steps.length,
          label: steps[currentStep - 1].label,
        })}
      </p>
      <ol className="flex items-center justify-between gap-1 sm:gap-2">
        {steps.map((step, idx) => {
          const isCompleted = step.num < currentStep;
          const isCurrent = step.num === currentStep;
          const clickable =
            Boolean(step.href) &&
            step.enabled &&
            (isCompleted || (step.num > currentStep && step.enabled));

          const circle = (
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
          );

          const label = (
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
          );

          return (
            <li
              key={step.num}
              className="flex flex-1 items-center gap-1.5 sm:gap-2"
            >
              <div className="flex items-center gap-1.5">
                {clickable && step.href ? (
                  <Link
                    href={step.href}
                    className="flex items-center gap-1.5 rounded-md outline-none ring-offset-background hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {circle}
                    {label}
                  </Link>
                ) : (
                  <>
                    {circle}
                    {label}
                  </>
                )}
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
