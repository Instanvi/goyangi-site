"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ClockCountdown, WarningCircle } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface HoldTimerProps {
  holdExpiresAt: number | null;
  onExpired: () => void;
  onReselect: () => void;
}

/** Countdown lives here so a 1s tick does not re-render the checkout form. */
export function HoldTimer({ holdExpiresAt, onExpired, onReselect }: HoldTimerProps) {
  const t = useTranslations("checkout");
  const [secondsLeft, setSecondsLeft] = useState(900);
  const expiredRef = useRef(false);

  useEffect(() => {
    expiredRef.current = false;
    if (!holdExpiresAt) return;

    const tick = () => {
      const diff = Math.max(0, Math.floor((holdExpiresAt - Date.now()) / 1000));
      setSecondsLeft((prev) => (prev === diff ? prev : diff));
      if (diff === 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpired();
      }
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [holdExpiresAt, onExpired]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const isExpired = secondsLeft === 0;
  const isLowTime = secondsLeft > 0 && secondsLeft < 180;

  return (
    <div
      role="status"
      className={cn(
        "mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold",
        isExpired
          ? "border-red-300 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
          : isLowTime
            ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
            : "border-primary-200 bg-primary-50 text-primary-700 dark:border-primary-900 dark:bg-primary-950/50 dark:text-primary-300"
      )}
    >
      <span className="inline-flex items-center gap-2">
        {isExpired ? (
          <WarningCircle size={20} weight="fill" />
        ) : (
          <ClockCountdown size={20} weight="duotone" />
        )}
        <span className="tabular-nums">
          {isExpired
            ? t("holdExpiredTitle")
            : t("holdTimer", { time: `${mins}:${secs}` })}
        </span>
      </span>

      {isExpired && (
        <Button type="button" variant="destructive" size="sm" onClick={onReselect}>
          {t("holdExpiredCta")}
        </Button>
      )}
    </div>
  );
}
