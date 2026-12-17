import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import {
  ArrowRight,
  CalendarCheck,
  Seat,
  Wallet,
  WhatsappLogo,
} from "@phosphor-icons/react/dist/ssr";
import {
  getCachedCities,
  getCachedOrganizations,
  getCachedPopularRoutes,
} from "@/lib/cache/directory";
import { ExploreDestinations } from "@/components/home/ExploreDestinations";
import { AppDownloadSection } from "@/components/home/AppDownloadSection";
import { HomeFaq } from "@/components/home/HomeFaq";
import { ReviewsCarousel } from "@/components/home/ReviewsCarousel";
import { StickyHomeSearch } from "@/components/home/StickyHomeSearch";
import { HomeOperators } from "@/features/organizations/components/home-operators";
import { BrandMark } from "@/components/brand/BrandMark";
import type { City, Operator, PopularRoute } from "@/lib/types";
import {
  homeSeoCopy,
  jsonLdScript,
  localeAlternates,
  seoKeywords,
  siteUrl,
} from "@/lib/seo";
import { formatDuration, formatXAF, getTodayISO } from "@/lib/utils";

export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const copy = homeSeoCopy(locale);

  return {
    title: { absolute: copy.title },
    description: copy.description,
    keywords: seoKeywords(locale),
    alternates: localeAlternates("/", locale),
    openGraph: {
      title: copy.title,
      description: copy.description,
      locale: locale === "fr" ? "fr_CM" : "en_CM",
      type: "website",
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [t, tBrand, cities, popularRoutes, operators] = await Promise.all([
    getTranslations("home"),
    getTranslations("brand"),
    getCachedCities().catch(() => [] as City[]),
    getCachedPopularRoutes() as Promise<PopularRoute[]>,
    getCachedOrganizations().catch(() => [] as Operator[]),
  ]);

  const today = getTodayISO();
  const origin = siteUrl();

  const faqItems = Array.from({ length: 10 }, (_, i) => {
    const n = i + 1;
    return {
      question: t(`faq${n}Q` as "faq1Q"),
      answer: t(`faq${n}A` as "faq1A"),
    };
  });

  const organizationLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Goyanki",
    url: origin,
    logo: `${origin}/brand/goyankilogo.png`,
    description: t("heroSubtitle"),
    areaServed: "CM",
  };

  const websiteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Goyanki",
    url: origin,
    inLanguage: locale === "fr" ? "fr-CM" : "en-CM",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${origin}/${locale}/search?from={from}&to={to}&date={date}`,
      },
      "query-input": "required name=from",
    },
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  const whyItems = [
    { icon: Seat, title: t("why1Title"), desc: t("why1Desc") },
    { icon: Wallet, title: t("why2Title"), desc: t("why2Desc") },
    { icon: WhatsappLogo, title: t("why3Title"), desc: t("why3Desc") },
    { icon: CalendarCheck, title: t("why4Title"), desc: t("why4Desc") },
  ];

  const reviews = [
    {
      name: "Nadine M.",
      route: "Douala → Yaoundé",
      text: "Picked seat 2A on Finexs VIP, paid with MTN MoMo in 15 seconds, and boarded with the QR code. Zero queue at Bepanda.",
      rating: 5,
    },
    {
      name: "Eric T.",
      route: "Yaoundé → Bafoussam",
      text: "The price calendar saved me 1,500 XAF just by shifting to the morning departure. Super clean on mobile.",
      rating: 5,
    },
    {
      name: "Amina S.",
      route: "Douala → Kribi",
      text: "I shared my ticket straight to WhatsApp for my family. Best bus booking experience in Cameroon.",
      rating: 5,
    },
  ];

  return (
    <main className="flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(organizationLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(websiteLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(faqLd) }}
      />

      <section className="relative isolate min-h-[min(72vh,560px)] overflow-hidden bg-primary-950 text-white">
        <Image
          src="/images/hero-bus-right.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[70%_center] motion-safe:animate-[hero-bus-drift_28s_ease-in-out_infinite_alternate] sm:object-[75%_center]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#1a0505]/92 via-[#6E0808]/78 to-[#A00C0C]/55"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.12),transparent_55%)]"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto flex min-h-[min(72vh,560px)] max-w-6xl flex-col justify-end px-4 pb-28 pt-16 sm:px-6 sm:pb-32 sm:pt-20 lg:px-8">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <BrandMark onBrand className="h-12 w-12 sm:h-14 sm:w-14" />
              <span className="font-heading text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">
                {tBrand("name")}
              </span>
            </div>
            <h1 className="mt-4 max-w-xl font-heading text-xl font-medium leading-snug tracking-tight text-white sm:text-2xl">
              {t("heroTitle")}
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              {t("heroSubtitle")}
            </p>
          </div>
        </div>
      </section>

      {/* Sticky search stays pinned under the header while page content scrolls */}
      <div className="relative z-10">
        <StickyHomeSearch cities={cities} />

        <section
          id="popular-routes"
          className="mx-auto w-full max-w-6xl px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8"
        >
          <h2 className="font-heading text-lg font-medium tracking-tight text-foreground sm:text-xl">
            {t("popularRoutesTitle")}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
            {t("popularRoutesSubtitle")}
          </p>

          <div className="mt-8 divide-y divide-border border-t border-border">
            {popularRoutes.map((route) => (
              <Link
                key={route.id}
                href={`/${locale}/search?from=${route.fromCityId}&to=${route.toCityId}&date=${today}&pax=1`}
                className="group flex items-center justify-between gap-4 py-4 transition-colors sm:py-5"
              >
                <div className="min-w-0">
                  <div className="font-heading text-lg font-medium text-foreground transition-colors group-hover:text-primary-600 dark:group-hover:text-primary-400">
                    {route.fromCityName} → {route.toCityName}
                  </div>
                  <div className="mt-1 text-xs text-neutral-600 sm:text-sm dark:text-neutral-400">
                    {route.durationMinutes > 0
                      ? `${formatDuration(route.durationMinutes, locale)} · `
                      : ""}
                    {route.dailyDepartures} daily buses
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="tabular-nums text-sm font-medium text-primary-600 dark:text-primary-400">
                    {t("fromPrice", {
                      price: formatXAF(route.fromPriceMinor, locale),
                    })}
                  </span>
                  <ArrowRight
                    size={18}
                    weight="bold"
                    className="text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary-600"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            ))}
          </div>
        </section>

        <ExploreDestinations cities={cities} />

        <HomeOperators initialOperators={operators} />

        <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <h2 className="font-heading text-lg font-medium text-foreground sm:text-xl">
            {t("whyTitle")}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
            {t("whySubtitle")}
          </p>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
            {whyItems.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="flex gap-4 rounded-md border border-border bg-card p-5 shadow-sm"
                >
                  <Icon
                    size={26}
                    weight="regular"
                    className="mt-0.5 shrink-0 text-primary-600 dark:text-primary-400"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h3 className="font-heading text-base font-medium text-foreground sm:text-lg">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                      {item.desc}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <HomeFaq />

        <AppDownloadSection
          badge={t("appBadge")}
          title={t("appTitle")}
          subtitle={t("appSubtitle")}
          bullet1={t("appBullet1")}
          bullet2={t("appBullet2")}
          bullet3={t("appBullet3")}
          appStoreSub={t("appStoreSub")}
          playStoreSub={t("playStoreSub")}
        />

        <section className="mx-auto w-full max-w-6xl px-4 py-20 pb-24 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-heading text-lg font-medium text-foreground sm:text-xl">
              {t("reviewsTitle")}
            </h2>
            <p className="mt-2 text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
              {t("reviewsSubtitle")}
            </p>
          </div>

          <div className="mt-8">
            <ReviewsCarousel reviews={reviews} />
          </div>
        </section>
      </div>
    </main>
  );
}
