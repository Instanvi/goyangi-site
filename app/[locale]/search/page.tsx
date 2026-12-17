import type { Metadata } from "next";
import { Suspense } from "react";
import {
  getCachedAmenities,
  getCachedCities,
  getCachedOrganizations,
} from "@/lib/cache/directory";
import { ResultsClient } from "@/components/results/ResultsClient";
import {
  FilterPanelSkeleton,
  ResultsListSkeleton,
} from "@/features/trips/components/trip-results-skeleton";
import { findCity } from "@/lib/cities";
import { localeAlternates, searchSeoCopy, seoKeywords } from "@/lib/seo";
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
  const alternates = localeAlternates("/search", locale);
  const keywords = seoKeywords(locale);

  if (!from && !to) {
    const copy = searchSeoCopy(locale);
    return {
      title: copy.title,
      description: copy.description,
      keywords,
      alternates,
    };
  }

  const cities = await getCachedCities().catch(() => [] as City[]);
  const fromCity = findCity(cities, from);
  const toCity = findCity(cities, to);

  if (fromCity && toCity) {
    const copy = searchSeoCopy(locale, {
      fromName: fromCity.name,
      toName: toCity.name,
      date,
    });
    return {
      title: copy.title,
      description: copy.description,
      keywords: [
        ...keywords,
        `${fromCity.name} ${toCity.name} bus`,
        `bus ${fromCity.name} ${toCity.name}`,
        locale === "fr"
          ? `billet bus ${fromCity.name} ${toCity.name}`
          : `${fromCity.name} to ${toCity.name} bus ticket`,
      ],
      alternates,
    };
  }

  const copy = searchSeoCopy(locale);
  return {
    title: copy.title,
    description: copy.description,
    keywords,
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
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[260px_1fr]">
          <div className="hidden lg:block">
            <FilterPanelSkeleton />
          </div>
          <ResultsListSkeleton tripCount={4} showConnection />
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
