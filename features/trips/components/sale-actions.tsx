"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Info } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { SaleMode, SaleOptions } from "../lib/origin-bookability";

interface SaleActionsProps {
  options: SaleOptions;
  soldOut?: boolean;
  /** Set to the number of passengers when the bus cannot seat them all. */
  notEnoughSeats?: number;
  onSelect: (mode: SaleMode) => void;
  /** Jump to the next day's trips when only today is blocked. */
  onNextDay?: () => void;
}

/** Book (pay the fare now) and Reserve (deposit, fare later) as separate actions. */
export function SaleActions({
  options,
  soldOut = false,
  notEnoughSeats = 0,
  onSelect,
  onNextDay,
}: SaleActionsProps) {
  const t = useTranslations("search");
  const [isPending, startSelect] = useTransition();
  const [picked, setPicked] = useState<SaleMode | null>(null);
  const { canBook, canReserve, bookBlock } = options;

  if (soldOut || notEnoughSeats > 0) {
    return (
      <Button type="button" disabled className="h-auto min-h-[44px] w-full whitespace-normal">
        {soldOut ? t("soldOut") : t("notEnoughSeats", { count: notEnoughSeats })}
      </Button>
    );
  }

  if (!canBook && !canReserve) {
    const offlineToday = bookBlock === "offline_same_day";
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            className="h-auto min-h-[52px] w-full flex-col gap-0.5 rounded-[5px] border border-border px-3 py-2"
          >
            <span className="inline-flex items-center gap-1.5 text-base font-medium">
              {t("counterOnlyBadge")}
              <Info size={18} weight="bold" aria-hidden="true" />
            </span>
            <span className="text-sm font-normal">
              {offlineToday ? t("offlineTodayShort") : t("stationClosedShort")}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          collisionPadding={16}
          className="w-80 max-w-[calc(100vw-2rem)]"
        >
          <p className="text-base font-medium text-foreground">
            {offlineToday ? t("offlineSameDayTitle") : t("stationClosedTitle")}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-foreground">
            {offlineToday ? t("offlineSameDayHint") : t("stationClosedHint")}
          </p>
          {offlineToday && onNextDay ? (
            <Button
              type="button"
              onClick={onNextDay}
              className="mt-4 min-h-[44px] w-full rounded-[5px]"
            >
              {t("seeNextDay")}
            </Button>
          ) : null}
        </PopoverContent>
      </Popover>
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
          className="h-auto min-h-[52px] w-full flex-col gap-0.5 rounded-[5px] bg-primary-500 px-3 py-2 shadow-xs hover:bg-primary-600"
        >
          <span className="text-base font-medium">{t("bookAction")}</span>
          <span className="text-sm font-normal">{t("bookActionHint")}</span>
        </Button>
      ) : null}
      {canReserve ? (
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          loading={isPending && picked === "reserve"}
          onClick={() => select("reserve")}
          className="h-auto min-h-[52px] w-full flex-col gap-0.5 rounded-[5px] border px-3 py-2"
        >
          <span className="text-base font-medium">{t("reserveAction")}</span>
          <span className="text-sm font-normal">
            {t("reserveActionHint")}
          </span>
        </Button>
      ) : null}
    </div>
  );
}
