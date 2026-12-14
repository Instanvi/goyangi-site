import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  ArrowRight,
  CalendarCheck,
  Seat,
  Star,
  Wallet,
  WhatsappLogo,
} from "@phosphor-icons/react/dist/ssr";
import {
  getCachedCities,
  getCachedOrganizations,
  getCachedPopularRoutes,
} from "@/lib/cache/directory";
import { SearchCard } from "@/components/search/SearchCard";
import { ExploreDestinations } from "@/components/home/ExploreDestinations";
import { AppDownloadSection } from "@/components/home/AppDownloadSection";
import { OperatorLogo } from "@/components/operators/OperatorLogo";
import { BrandMark } from "@/components/brand/BrandMark";
import type { City, Operator, PopularRoute } from "@/lib/types";
import { formatDuration, formatXAF, getTodayISO } from "@/lib/utils";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [t, tBrand, cities, popularRoutes, operators] = await Promise.all([
    getTranslations("home"),
    getTranslations("brand"),
    getCachedCities() as Promise<City[]>,
    getCachedPopularRoutes() as Promise<PopularRoute[]>,
    getCachedOrganizations() as Promise<Operator[]>,
  ]);

  const today = getTodayISO();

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
      <section className="relative isolate min-h-[min(72vh,560px)] overflow-hidden bg-primary-950 text-white">
        <Image
          src="/images/bus.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#1a0505]/92 via-[#6E0808]/78 to-[#A00C0C]/55"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.12),transparent_55%)]"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto flex min-h-[min(72vh,560px)] max-w-6xl flex-col justify-end px-4 pb-24 pt-16 sm:px-6 sm:pb-28 sm:pt-20 lg:px-8">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <BrandMark onBrand className="h-12 w-12 sm:h-14 sm:w-14" />
              <span className="font-heading text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">
                {tBrand("name")}
              </span>
            </div>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              {t("heroSubtitle")}
            </p>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-12 w-full max-w-6xl px-4 pb-10 sm:-mt-14 sm:px-6 sm:pb-12 lg:px-8">
        <div className="min-h-[168px] sm:min-h-[152px]">
          <SearchCard cities={cities} />
        </div>
      </section>

      <section
        id="popular-routes"
        className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8"
      >
        <h2 className="font-heading text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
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

      <section id="operators" className="py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-2xl font-medium text-foreground sm:text-3xl">
            {t("operatorsTitle")}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
            {t("operatorsSubtitle")}
          </p>

          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {operators.map((op) => (
              <li
                key={op.id}
                className="flex items-center gap-3 rounded-md border border-border bg-card px-3 py-3 sm:px-4"
                title={op.name}
              >
                <OperatorLogo name={op.name} logo={op.logo} size={40} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {op.name}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="font-heading text-2xl font-medium text-foreground sm:text-3xl">
          {t("whyTitle")}
        </h2>
        <p className="mt-2 max-w-xl text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
          {t("whySubtitle")}
        </p>

        <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-x-12 sm:gap-y-10 lg:gap-x-16">
          {whyItems.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="flex gap-4">
                <Icon
                  size={26}
                  weight="duotone"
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

      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="font-heading text-2xl font-medium text-foreground sm:text-3xl">
          {t("reviewsTitle")}
        </h2>
        <p className="mt-2 text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
          {t("reviewsSubtitle")}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {reviews.map((rev) => (
            <blockquote
              key={rev.name}
              className="flex flex-col rounded-md border border-border px-5 py-5"
            >
              <div className="flex items-center gap-0.5 text-amber-500">
                {Array.from({ length: rev.rating }).map((_, i) => (
                  <Star key={i} size={14} weight="fill" aria-hidden="true" />
                ))}
              </div>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-foreground">
                &ldquo;{rev.text}&rdquo;
              </p>
              <footer className="mt-5 border-t border-border pt-4 text-xs">
                <cite className="not-italic font-medium text-foreground">
                  {rev.name}
                </cite>
                <span className="mt-0.5 block text-neutral-500 dark:text-neutral-400">
                  {rev.route}
                </span>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-5 rounded-md border border-border px-5 py-6 sm:flex-row sm:items-center sm:px-7 sm:py-7">
          <div className="min-w-0">
            <h2 className="font-heading text-xl font-medium text-foreground sm:text-2xl">
              {t("whatsappCtaTitle")}
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-neutral-600 dark:text-neutral-400">
              {t("whatsappCtaSubtitle")}
            </p>
          </div>
          <a
            href="https://wa.me/237670000111?text=Hello%20Goyanki%2C%20I%20need%20help%20booking%20a%20bus%20ticket."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-md bg-[#16A34A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#15803D]"
          >
            <WhatsappLogo size={20} weight="fill" aria-hidden="true" />
            <span>{t("whatsappCtaButton")}</span>
          </a>
        </div>
      </section>
    </main>
  );
}
