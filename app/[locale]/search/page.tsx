import { Suspense } from "react";
import {
  getCachedAmenities,
  getCachedCities,
  getCachedOrganizations,
} from "@/lib/cache/directory";
import { ResultsClient } from "@/components/results/ResultsClient";
import type { AmenityCatalogItem, City, Operator } from "@/lib/types";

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
