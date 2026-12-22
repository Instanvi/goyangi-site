"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { SaleMode, SaleOptions } from "../lib/origin-bookability";

interface SaleActionsProps {
  options: SaleOptions;
  soldOut?: boolean;
  onSelect: (mode: SaleMode) => void;
}

/** Book (pay the fare now) and Reserve (deposit, fare later) as separate actions. */
export function SaleActions({
  options,
  soldOut = false,
  onSelect,
}: SaleActionsProps) {
  const t = useTranslations("search");
  const [isPending, startSelect] = useTransition();
  const [picked, setPicked] = useState<SaleMode | null>(null);
  const { canBook, canReserve, bookBlock } = options;

  if (soldOut) {
    return (
      <Button type="button" disabled className="min-h-[44px] w-full">
        {t("soldOut")}
      </Button>
    );
  }

  if (!canBook && !canReserve) {
    return (
      <div className="w-full rounded-[5px] border border-red-200 bg-red-50 px-3 py-2 text-left text-xs text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
        <p className="font-medium">{t("counterOnlyBadge")}</p>
        <p className="mt-0.5">
          {bookBlock === "offline_same_day"
            ? t("offlineSameDayHint")
            : t("stationClosedHint")}
        </p>
      </div>
    );
  }

  const select = (mode: SaleMode) => {
    setPicked(mode);
    startSelect(() => onSelect(mode));
  };

  return (
    <div className="flex w-full flex-col gap-2 sm:flex-row lg:flex-col">
      {canBook ? (
        <Button
          type="button"
          disabled={isPending}
          loading={isPending && picked === "book"}
          onClick={() => select("book")}
          className="h-auto min-h-[48px] w-full flex-col gap-0 rounded-[5px] bg-primary-500 px-4 py-1.5 shadow-xs hover:bg-primary-600"
        >
          <span className="text-sm font-medium">{t("bookAction")}</span>
          <span className="text-[11px] font-normal">{t("bookActionHint")}</span>
        </Button>
      ) : null}
      {canReserve ? (
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          loading={isPending && picked === "reserve"}
          onClick={() => select("reserve")}
          className="h-auto min-h-[48px] w-full flex-col gap-0 rounded-[5px] border px-4 py-1.5"
        >
          <span className="text-sm font-medium">{t("reserveAction")}</span>
          <span className="text-[11px] font-normal">
            {t("reserveActionHint")}
          </span>
        </Button>
      ) : null}
    </div>
  );
}
