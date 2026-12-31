"use client";

import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { formatDate } from "@/lib/utils";
import { reviewsService } from "../reviews.service";
import { Stars } from "./stars";

/** The latest reviews of an agency, shown in the details of its trips. */
export function AgencyReviews({ organizationId }: { organizationId: string }) {
  const t = useTranslations("reviews");
  const locale = useLocale();
  const { data: reviews = [], isError } = useQuery({
    queryKey: ["reviews", "agency", organizationId],
    queryFn: () => reviewsService.forAgency(organizationId, 3),
    staleTime: 5 * 60_000,
    retry: 1,
  });
  if (isError) return <p className="text-sm text-muted-foreground">{t("loadFailed")}</p>;
  return (
    <ul className="space-y-3">
      {reviews.map((r) => (
        <li key={r.id} className="text-sm">
          <div className="flex flex-wrap items-center gap-x-2">
            <Stars rating={r.rating} label={t("stars", { count: r.rating })} />
            <span className="font-medium text-foreground">{r.author ?? t("passenger")}</span>
            <span className="text-muted-foreground">{formatDate(r.createdAt, locale)}</span>
          </div>
          {r.comment ? <p className="mt-1 max-w-prose break-words text-foreground">{r.comment}</p> : null}
          {r.reply ? (
            <p className="mt-1 max-w-prose break-words text-muted-foreground">
              {t("replyFrom", { agency: r.organization.name })} {r.reply}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
