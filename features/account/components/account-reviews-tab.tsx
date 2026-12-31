"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Star } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { EmptyAccountState } from "@/features/account/components/empty-account-state";
import { ReviewForm } from "@/features/reviews/components/review-form";
import { Stars } from "@/features/reviews/components/stars";
import { reviewsService } from "@/features/reviews/reviews.service";
import type { ReviewableTrip } from "@/features/reviews/types";
import { formatDate } from "@/lib/utils";

interface AccountReviewsTabProps {
  userId: string;
  pending: ReviewableTrip[];
  isLoading: boolean;
}

/** Finished trips to rate, then the reviews already written. */
export function AccountReviewsTab({ userId, pending, isLoading }: AccountReviewsTabProps) {
  const t = useTranslations("reviews");
  const locale = useLocale();
  const [open, setOpen] = useState<string | null>(null);
  const mine = useQuery({
    queryKey: ["reviews", "mine", userId],
    queryFn: reviewsService.mine,
    retry: 1,
  });

  if (isLoading || mine.isPending) {
    return <div className="h-24 animate-pulse rounded-2xl border border-border bg-card" />;
  }
  if (mine.isError) {
    return <p className="text-sm text-muted-foreground">{t("loadFailed")}</p>;
  }
  if (pending.length === 0 && mine.data.length === 0) {
    return (
      <EmptyAccountState
        icon={Star}
        title={t("empty")}
        subtitle={t("emptyHint")}
        ctaLabel={t("searchBuses")}
        href={`/${locale}`}
      />
    );
  }

  return (
    <div className="space-y-6">
      {pending.length > 0 ? (
        <section className="space-y-3">
          <h2 className="font-heading text-base font-medium text-foreground">{t("toRate")}</h2>
          {pending.map((trip) => (
            <article key={trip.tripId} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {trip.origin} → {trip.destination}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {trip.organizationName} · {formatDate(trip.departureAt, locale)}
                  </p>
                </div>
                {open === trip.tripId ? null : (
                  <Button variant="outline" onClick={() => setOpen(trip.tripId)}>
                    {t("rate")}
                  </Button>
                )}
              </div>
              {open === trip.tripId ? <ReviewForm tripId={trip.tripId} /> : null}
            </article>
          ))}
        </section>
      ) : null}

      {mine.data.length > 0 ? (
        <section className="space-y-3">
          <h2 className="font-heading text-base font-medium text-foreground">{t("mine")}</h2>
          {mine.data.map((r) => (
            <article key={r.id} className="space-y-1.5 rounded-2xl border border-border bg-card p-4 text-sm sm:p-5">
              <Stars rating={r.rating} label={t("stars", { count: r.rating })} />
              <p className="text-muted-foreground">
                {r.organization.name} · {r.origin} → {r.destination} · {formatDate(r.departureAt, locale)}
              </p>
              {r.comment ? <p className="max-w-prose break-words text-foreground">{r.comment}</p> : null}
              {r.reply ? (
                <p className="max-w-prose break-words text-muted-foreground">
                  {t("replyFrom", { agency: r.organization.name })} {r.reply}
                </p>
              ) : null}
              {r.hidden ? <p className="text-muted-foreground">{t("hiddenNote")}</p> : null}
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}
