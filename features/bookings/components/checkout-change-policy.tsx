"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowsClockwise, ShieldCheck } from "@phosphor-icons/react";
import { useChangePolicy } from "@/features/pricing/hooks/use-pricing";
import { formatDuration, formatXAF } from "@/lib/utils";

function byHours<T extends { minHoursBeforeDeparture: number }>(tiers: T[]) {
  return [...tiers].sort((a, b) => b.minHoursBeforeDeparture - a.minHoursBeforeDeparture);
}

export function CheckoutChangePolicy({ organizationId }: { organizationId?: string }) {
  const t = useTranslations("checkout.changePolicy");
  const locale = useLocale();
  const { data } = useChangePolicy(organizationId);
  if (!data) return null;

  const cancelTiers = byHours(data.cancellation.tiers);
  const changeTiers = byHours(data.reschedule.tiers);
  const when = (tiers: { minHoursBeforeDeparture: number }[], i: number) => {
    const hours = tiers[i].minHoursBeforeDeparture;
    return hours > 0 || i === 0
      ? t("hoursBefore", { hours })
      : t("under", { hours: tiers[i - 1].minHoursBeforeDeparture });
  };
  const duration = (minutes: number) => formatDuration(minutes, locale);
  const lowestCancel = cancelTiers[cancelTiers.length - 1];

  return (
    <section className="space-y-4 border-t border-border pt-8">
      <h2 className="font-heading text-base font-medium text-foreground sm:text-lg">
        {t("title")}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border p-4 text-sm">
          <h3 className="flex items-center gap-2 text-base text-foreground">
            <ShieldCheck size={16} className="text-emerald-600" aria-hidden="true" />
            {t("cancellation")}
          </h3>
          <ul className="mt-3 space-y-1.5 text-muted-foreground">
            {cancelTiers.length === 0 ? <li>{t("noRefund")}</li> : null}
            {cancelTiers.map((tier, i) => (
              <li key={tier.minHoursBeforeDeparture} className="flex justify-between gap-3">
                <span>{when(cancelTiers, i)}</span>
                <span className="text-right tabular-nums text-foreground">
                  {t("refund", { percent: tier.refundPercent })}
                  {tier.minFeeMinor > 0 ? (
                    <span className="block text-xs text-muted-foreground">
                      {t("minFee", { amount: formatXAF(tier.minFeeMinor, locale) })}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
            {lowestCancel && lowestCancel.minHoursBeforeDeparture > 0 ? (
              <li>{t("noRefundUnder", { hours: lowestCancel.minHoursBeforeDeparture })}</li>
            ) : null}
            {data.cancellation.cutoffMinutes > 0 &&
            (!lowestCancel ||
              data.cancellation.cutoffMinutes > lowestCancel.minHoursBeforeDeparture * 60) ? (
              <li>{t("cancelCutoff", { time: duration(data.cancellation.cutoffMinutes) })}</li>
            ) : null}
          </ul>
        </div>

        <div className="rounded-xl border border-border p-4 text-sm">
          <h3 className="flex items-center gap-2 text-base text-foreground">
            <ArrowsClockwise size={16} className="text-primary-500" aria-hidden="true" />
            {t("changes")}
          </h3>
          <ul className="mt-3 space-y-1.5 text-muted-foreground">
            {data.reschedule.enabled ? (
              <>
                {changeTiers.map((tier, i) => (
                  <li key={tier.minHoursBeforeDeparture} className="flex justify-between gap-3">
                    <span>
                      {changeTiers.length === 1
                        ? t("changeFee")
                        : i === changeTiers.length - 1
                          ? t("under", { hours: changeTiers[i - 1].minHoursBeforeDeparture })
                          : when(changeTiers, i)}
                    </span>
                    <span className="text-right tabular-nums text-foreground">
                      {tier.feeType === "percentage"
                        ? t("percentFee", { percent: tier.feeValue })
                        : t("fixedFee", { amount: formatXAF(tier.feeValue, locale) })}
                    </span>
                  </li>
                ))}
                <li>{t("fareDifference")}</li>
                <li>{t("maxChanges", { count: data.reschedule.maxChangesPerTicket })}</li>
                {data.reschedule.cutoffMinutes > 0 ? (
                  <li>{t("changeCutoff", { time: duration(data.reschedule.cutoffMinutes) })}</li>
                ) : null}
                <li>{data.reschedule.selfService ? t("selfService") : t("atCounter")}</li>
              </>
            ) : (
              <li>{t("noChanges")}</li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}
