import { getCachedCities } from "@/lib/cache/directory";
import { RoutesDirectory } from "@/components/routes/RoutesDirectory";
import type { City } from "@/lib/types";

export default async function RoutesPage() {
  const cities = await getCachedCities().catch(() => [] as City[]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-extrabold text-foreground sm:text-3xl">
          Intercity Bus Routes in Cameroon
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse active corridors, compare lowest XAF fares, and jump straight to live seat availability.
        </p>
      </div>

      <RoutesDirectory cities={cities} />
    </main>
  );
}
