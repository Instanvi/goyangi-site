import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import {
  getCachedCities,
  getCachedOrganizations,
} from "@/lib/cache/directory";
import { OperatorLogo } from "@/components/operators/OperatorLogo";
import type { City, Operator } from "@/lib/types";
import { getTodayISO } from "@/lib/utils";

export default async function OperatorsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [operators, cities] = await Promise.all([
    getCachedOrganizations() as Promise<Operator[]>,
    getCachedCities().catch(() => [] as City[]),
  ]);
  const today = getTodayISO();
  const defaultFrom = cities[0]?.id ?? "douala";
  const defaultTo =
    cities.find((c) => c.id !== defaultFrom)?.id ?? cities[1]?.id ?? "yaounde";

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
          Cameroon Bus Operators
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Partner agencies open for online booking. Pick one to search live
          departures.
        </p>
      </div>

      {operators.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No operators are accepting online reservations right now.
        </div>
      ) : (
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
      )}
    </main>
  );
}
