import { Suspense } from "react";
import { getCities, getOperators } from "@/lib/api/trips";
import { ResultsClient } from "@/components/results/ResultsClient";

export default async function SearchPage() {
  const [cities, operators] = await Promise.all([getCities(), getOperators()]);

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
      <ResultsClient cities={cities} operators={operators} />
    </Suspense>
  );
}
