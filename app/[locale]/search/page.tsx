import type { Metadata } from "next";
import { Suspense } from "react";
import {
  getCachedAmenities,
  getCachedCities,
  getCachedOrganizations,
} from "@/lib/cache/directory";
import { ResultsClient } from "@/components/results/ResultsClient";
import { findCity } from "@/lib/cities";
import { localeAlternates } from "@/lib/seo";
import type { AmenityCatalogItem, City, Operator } from "@/lib/types";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ from?: string; to?: string; date?: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { from, to, date } = await searchParams;
  const isFr = locale === "fr";
  const alternates = localeAlternates("/search", locale);

  const defaultTitle = isFr ? "Rechercher des bus" : "Search buses";
  const defaultDescription = isFr
    ? "Comparez les départs interurbains au Cameroun, choisissez votre siège et payez avec MTN MoMo ou Orange Money."
    : "Compare intercity bus departures across Cameroon, pick your seat, and pay with MTN MoMo or Orange Money.";

  if (!from && !to) {
    return {
      title: defaultTitle,
      description: defaultDescription,
      alternates,
    };
  }

  const cities = await getCachedCities().catch(() => [] as City[]);
  const fromCity = findCity(cities, from);
  const toCity = findCity(cities, to);

  if (fromCity && toCity) {
    const route = `${fromCity.name} → ${toCity.name}`;
    const title = date
      ? isFr
        ? `Bus ${route} · ${date}`
        : `Buses ${route} · ${date}`
      : isFr
        ? `Bus ${route}`
        : `Buses ${route}`;
    return {
      title,
      description: isFr
        ? `Horaires et prix pour ${route}. Réservez en ligne sur Goyanki.`
        : `Schedules and fares for ${route}. Book online with Goyanki.`,
      alternates,
    };
  }

  return {
    title: defaultTitle,
    description: defaultDescription,
    alternates,
  };
}

export default async function SearchPage() {
  const [cities, operators, amenities] = await Promise.all([
    getCachedCities().catch(() => [] as City[]),
    getCachedOrganizations().catch(() => [] as Operator[]),
    getCachedAmenities().catch(() => [] as AmenityCatalogItem[]),
  ]);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8">
          <div className="h-24 animate-pulse rounded-2xl bg-muted" />
          <div className="mt-6 space-y-4">
            <div className="h-44 animate-pulse rounded-2xl bg-muted" />
            <div className="h-44 animate-pulse rounded-2xl bg-muted" />
          </div>
        </div>
      }
    >
      <ResultsClient
        cities={cities}
        operators={operators}
        amenities={amenities}
      />
    </Suspense>
  );
}
