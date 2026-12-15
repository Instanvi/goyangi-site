"use client";

import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { OperatorLogo } from "@/features/organizations/components/operator-logo";
import { useOrganizations } from "@/features/organizations/hooks/use-organizations";
import type { Operator } from "@/lib/types";

interface OperatorsDirectoryProps {
  locale: string;
  defaultFrom: string;
  defaultTo: string;
  today: string;
  initialOperators?: Operator[];
}

/** Operators listing page — loads via axios + TanStack Query. */
export function OperatorsDirectory({
  locale,
  defaultFrom,
  defaultTo,
  today,
  initialOperators = [],
}: OperatorsDirectoryProps) {
  const { data: operators = initialOperators, isFetching } = useOrganizations({
    initialData: initialOperators,
  });

  if (operators.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        {isFetching
          ? "Loading operators…"
          : "No operators are accepting online reservations right now."}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {operators.map((op) => (
        <article
          key={op.id}
          className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <OperatorLogo name={op.name} logo={op.logo} size={48} />
            <div className="min-w-0">
              <h2 className="font-heading truncate text-base font-bold text-foreground">
                {op.name}
              </h2>
              {op.slug ? (
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {op.slug}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5">
            <span className="text-xs font-medium text-muted-foreground">
              Online booking open
            </span>
            <Link
              href={`/${locale}/search?from=${encodeURIComponent(defaultFrom)}&to=${encodeURIComponent(defaultTo)}&date=${today}&pax=1&operator=${encodeURIComponent(op.id)}`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-primary-500 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-primary-600"
            >
              <span>View buses</span>
              <ArrowRight size={14} weight="bold" />
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
