"use client";

import { useTranslations } from "next-intl";
import type { PricingAppliedRule } from "../types";

/** Core labels seat and class rules in English; operators name the other rules. */
export function useRuleLabel() {
  const t = useTranslations("checkout");
  return (rule: PricingAppliedRule) => {
    const type = rule.label.split(": ")[1] ?? rule.label;
    if (rule.dimension === "seat_category") {
      return t("seatPriceRule", {
        type:
          type === "window"
            ? t("seatWindow")
            : type === "aisle"
              ? t("seatAisle")
              : type.replaceAll("_", " "),
      });
    }
    if (rule.dimension === "bus_category") {
      return t("classPriceRule", { type: type.replaceAll("_", " ") });
    }
    return rule.label;
  };
}
