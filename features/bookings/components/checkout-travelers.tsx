"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { PassengerDraft } from "@/features/bookings/store";
import type { OnlineCustomerInput } from "@/lib/types";

export function CheckoutTravelers({
  customer,
  passengers,
  editHref,
}: {
  customer: OnlineCustomerInput | null;
  passengers: PassengerDraft[];
  editHref: string;
}) {
  const t = useTranslations("checkout");

  return (
    <section className="space-y-3 border-t border-border pt-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-medium text-foreground sm:text-lg">
            {t("travelers")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {customer
              ? t("contactLine", {
                  name: [`${customer.firstName} ${customer.lastName}`, customer.phone]
                    .filter(Boolean)
                    .join(" · "),
                })
              : null}
          </p>
        </div>
        <Link
          href={editHref}
          className="shrink-0 text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
        >
          {t("edit")}
        </Link>
      </div>
      <ul className="divide-y divide-border rounded-md border border-border">
        {passengers.map((p) => (
          <li
            key={p.seatNumber}
            className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
          >
            <span className="font-medium text-foreground">
              {p.firstName} {p.lastName}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {t("seatNumber", { seat: p.seatNumber })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
