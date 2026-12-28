"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { AccountPromoItem } from "@/lib/types";
import { cn, formatXAF } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";

interface PromoListProps {
  promos: AccountPromoItem[];
  selectedCode: string;
  onSelect: (code: string) => void;
  compact?: boolean;
  className?: string;
}

export function PromoList({
  promos,
  selectedCode,
  onSelect,
  compact = false,
  className,
}: PromoListProps) {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const rowClass = cn(
    "flex cursor-pointer items-center border px-3 text-sm",
    compact ? "gap-2 rounded-lg py-2" : "gap-3 rounded-md py-2.5"
  );

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label className={cn(rowClass, "border-border")}>
        <input
          type="radio"
          name="promoCode"
          checked={!selectedCode}
          onChange={() => onSelect("")}
          className="accent-primary-500"
        />
        <span>{t("promoNone")}</span>
      </label>
      {promos.map((promo) => (
        <label
          key={promo.assignmentId}
          className={cn(
            rowClass,
            "justify-between transition-colors",
            selectedCode === promo.code
              ? "border-primary-500 bg-primary-500/5"
              : "border-border"
          )}
        >
          <span className={cn("flex items-center", compact ? "gap-2" : "gap-3")}>
            <input
              type="radio"
              name="promoCode"
              checked={selectedCode === promo.code}
              onChange={() => onSelect(promo.code)}
              className="accent-primary-500"
            />
            <span>
              <span className="font-medium tracking-wide">{promo.code}</span>
              {promo.label ? (
                <span className="ml-2 text-muted-foreground">{promo.label}</span>
              ) : null}
            </span>
          </span>
          <span className="tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
            −{formatXAF(promo.discountMinor, locale)}
          </span>
        </label>
      ))}
    </div>
  );
}

export function CheckoutPromoSection(props: PromoListProps) {
  const t = useTranslations("checkout");
  const [open, setOpen] = useState(false);
  const signedIn = useAuthStore((s) => Boolean(s.user?.id));
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const count = props.promos.length;

  return (
    <section className="border-t border-border pt-6">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => (signedIn ? setOpen((value) => !value) : openAuthModal())}
        className="min-h-11 text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
      >
        {count > 0 ? t("promoAvailable", { count }) : t("promoLink")}
      </button>
      {open && signedIn ? (
        count > 0 ? (
          <PromoList {...props} className="mt-2" />
        ) : (
          <p className="text-sm text-muted-foreground">{t("promoEmpty")}</p>
        )
      ) : null}
    </section>
  );
}
