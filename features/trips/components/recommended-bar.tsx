"use client";

import { useTranslations } from "next-intl";
import { ThumbsUp } from "@phosphor-icons/react";

/** Marks the one option we suggest first. */
export function RecommendedBar() {
  const t = useTranslations("search");
  return (
    <div className="flex items-center gap-2 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-900 sm:px-5 dark:bg-emerald-950/40 dark:text-emerald-200">
      <ThumbsUp size={15} weight="fill" aria-hidden="true" />
      {t("recommended")}
    </div>
  );
}
