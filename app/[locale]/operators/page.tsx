import type { Metadata } from "next";
import {
  getCachedCities,
  getCachedOrganizations,
} from "@/lib/cache/directory";
import { OperatorsDirectory } from "@/features/organizations/components/operators-directory";
import { localeAlternates } from "@/lib/seo";
import type { City, Operator } from "@/lib/types";
import { getTodayISO } from "@/lib/utils";

export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isFr = locale === "fr";

  return {
    title: isFr ? "Compagnies de bus" : "Bus Operators",
    description: isFr
      ? "Agences partenaires ouvertes à la réservation en ligne au Cameroun. Choisissez-en une pour voir les départs."
      : "Partner agencies open for online booking in Cameroon. Pick one to search live departures.",
    alternates: localeAlternates("/operators", locale),
  };
}

export default async function OperatorsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [operators, cities] = await Promise.all([
    getCachedOrganizations().catch(() => [] as Operator[]),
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

      <OperatorsDirectory
        locale={locale}
        defaultFrom={defaultFrom}
        defaultTo={defaultTo}
        today={today}
        initialOperators={operators}
      />
    </main>
  );
}
