import type { Metadata } from "next";
import {
  getCachedCities,
  getCachedExploreDestinations,
} from "@/lib/cache/directory";
import { RoutesDirectory } from "@/components/routes/RoutesDirectory";
import { localeAlternates } from "@/lib/seo";
import type { City, ExploreDestination } from "@/lib/types";

export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isFr = locale === "fr";

  return {
    title: isFr
      ? "Itinéraires de bus interurbains"
      : "Intercity Bus Routes",
    description: isFr
      ? "Parcourez les corridors actifs au Cameroun, comparez les tarifs XAF et consultez les places disponibles."
      : "Browse active corridors across Cameroon, compare XAF fares, and jump to live seat availability.",
    alternates: localeAlternates("/routes", locale),
  };
}

export default async function RoutesPage() {
  const cities = await getCachedCities().catch(() => [] as City[]);
  const topOrigins = cities.slice(0, 5);
  const exploreEntries = await Promise.all(
    topOrigins.map(async (origin) => {
      const destinations = await getCachedExploreDestinations(origin.id).catch(
        () => [] as ExploreDestination[]
      );
      return [origin.id, destinations] as const;
    })
  );
  const initialExplore = Object.fromEntries(exploreEntries) as Record<
    string,
    ExploreDestination[]
  >;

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

      <RoutesDirectory cities={cities} initialExplore={initialExplore} />
    </main>
  );
}
