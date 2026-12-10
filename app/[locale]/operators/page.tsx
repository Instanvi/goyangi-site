import Link from "next/link";
import {
  ArrowRight,
  Bus,
  CheckCircle,
  Snowflake,
  Star,
  WifiHigh,
  PlugCharging,
} from "@phosphor-icons/react/dist/ssr";
import { getOperators } from "@/lib/api/trips";
import { getTodayISO } from "@/lib/utils";

export default async function OperatorsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const operators = await getOperators();
  const today = getTodayISO();

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
          Verified Cameroon Bus Operators
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Compare partner agencies by rider rating, fleet size, VIP & Standard classes, and live departures.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {operators.map((op) => (
          <article
            key={op.id}
            className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-md"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-11 w-12 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold text-white shadow-xs"
                    style={{ backgroundColor: op.accentColor }}
                  >
                    {op.shortName}
                  </span>
                  <div>
                    <h2 className="font-heading text-base font-bold text-foreground">
                      {op.name}
                    </h2>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Star size={13} weight="fill" className="text-amber-500" />
                      <span className="tabular-nums font-semibold text-foreground">
                        {op.rating}
                      </span>
                      <span>({op.reviewCount} reviews)</span>
                    </div>
                  </div>
                </div>

                {op.verified && (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle size={12} weight="fill" />
                    Verified
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1">
                  <Bus size={13} />
                  {op.fleetSize} coaches
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1">
                  <Snowflake size={13} />
                  AC
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1">
                  <PlugCharging size={13} />
                  USB
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1">
                  <WifiHigh size={13} />
                  VIP Wi-Fi
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Daily VIP (2x2) and Standard (2x3) intercity departures connecting Douala, Yaoundé, Bafoussam, Kribi, and Bamenda.
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                Live seat map enabled
              </span>
              <Link
                href={`/${locale}/search?from=douala&to=yaounde&date=${today}&pax=1&operator=${op.id}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-primary-500 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-primary-600"
              >
                <span>View buses</span>
                <ArrowRight size={14} weight="bold" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
