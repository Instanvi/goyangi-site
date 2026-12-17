"use client";

import { useTranslations } from "next-intl";
import { OperatorLogo } from "@/features/organizations/components/operator-logo";
import { useOrganizations } from "@/features/organizations/hooks/use-organizations";
import type { Operator } from "@/lib/types";

interface HomeOperatorsProps {
  initialOperators?: Operator[];
}

/** Home “Trusted bus operators” grid — loads via axios + TanStack Query. */
export function HomeOperators({ initialOperators = [] }: HomeOperatorsProps) {
  const t = useTranslations("home");
  const { data: operators = initialOperators, isFetching, isError } =
    useOrganizations({ initialData: initialOperators });

  return (
    <section id="operators" className="py-20 sm:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 className="font-heading text-lg font-medium text-foreground sm:text-xl">
          {t("operatorsTitle")}
        </h2>
        <p className="mt-2 max-w-xl text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
          {t("operatorsSubtitle")}
        </p>

        {operators.length === 0 ? (
          <p className="mt-8 text-sm text-muted-foreground">
            {isFetching
              ? "Loading operators…"
              : isError
                ? "Could not load operators. Check that Core is reachable."
                : "No operators are accepting online reservations right now."}
          </p>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {operators.map((op) => (
              <li
                key={op.id}
                className="flex items-center gap-3 rounded-md border border-border bg-card px-3 py-3 sm:px-4"
                title={op.name}
              >
                <OperatorLogo name={op.name} logo={op.logo} size={40} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {op.name}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
