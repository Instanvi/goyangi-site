import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import {
  getCachedCities,
  getCachedExploreDestinations,
} from "@/lib/cache/directory";
import { RoutesDirectory } from "@/components/routes/RoutesDirectory";
import {
  POPULAR_SEO_CORRIDORS,
  breadcrumbJsonLd,
  buildPageMetadata,
  jsonLdScript,
  routesSeoCopy,
  seoKeywords,
  siteUrl,
} from "@/lib/seo";
import type { City, ExploreDestination } from "@/lib/types";

export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const copy = routesSeoCopy(locale);

  return buildPageMetadata({
    locale,
    path: "/routes",
    title: copy.title,
    description: copy.description,
    keywords: seoKeywords(locale),
  });
}

export default async function RoutesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isFr = locale === "fr";
  const base = siteUrl();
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

  const breadcrumbLd = breadcrumbJsonLd([
    { name: isFr ? "Accueil" : "Home", url: `${base}/${locale}` },
    { name: isFr ? "Itinéraires" : "Routes", url: `${base}/${locale}/routes` },
  ]);

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: isFr
      ? "Corridors de bus populaires au Cameroun"
      : "Popular intercity bus routes in Cameroon",
    itemListElement: POPULAR_SEO_CORRIDORS.map((c, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: `${c.fromName} → ${c.toName}`,
      url: `${base}/${locale}/routes/${c.slug}`,
    })),
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(itemListLd) }}
      />

      <div className="mb-6">
        <h1 className="font-heading text-xl font-medium text-foreground sm:text-2xl">
          {isFr
            ? "Itinéraires de bus interurbains au Cameroun"
            : "Intercity Bus Routes in Cameroon"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isFr
            ? "Parcourez les corridors actifs, comparez les meilleurs tarifs en XAF et accédez aux sièges disponibles en direct."
            : "Browse active corridors, compare lowest XAF fares, and jump straight to live seat availability."}
        </p>
      </div>

      <RoutesDirectory cities={cities} initialExplore={initialExplore} />

      <section className="mt-12 border-t border-border pt-10">
        <h2 className="font-heading text-lg font-medium text-foreground sm:text-xl">
          {isFr ? "Lignes les plus recherchées" : "Most searched corridors"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {isFr
            ? "Horaires indicatifs, durées et réservation rapide vers les principales villes du Cameroun."
            : "Typical travel times, route details, and instant booking across Cameroon's major cities."}
        </p>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {POPULAR_SEO_CORRIDORS.map((c) => (
            <Link
              key={c.slug}
              href={`/${locale}/routes/${c.slug}`}
              className="group flex items-center justify-between rounded-lg border border-border bg-card p-3.5 shadow-sm transition-colors hover:border-primary-300"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground group-hover:text-primary-700 dark:group-hover:text-primary-300">
                  {c.fromName} → {c.toName}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  ~{c.distanceKm} km · {c.typicalDuration}
                </p>
              </div>
              <ArrowRight
                size={15}
                className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary-600"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
