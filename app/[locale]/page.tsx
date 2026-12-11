import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  ArrowRight,
  Armchair,
  DeviceMobile,
  QrCode,
  ArrowsClockwise,
  Star,
  WhatsappLogo,
  ShieldCheck,
} from "@phosphor-icons/react/dist/ssr";
import { getCities, getOperators, getPopularRoutes } from "@/lib/api/trips";
import { SearchCard } from "@/components/search/SearchCard";
import { ExploreDestinations } from "@/components/home/ExploreDestinations";
import { AppDownloadSection } from "@/components/home/AppDownloadSection";
import { formatDuration, formatXAF, getTodayISO } from "@/lib/utils";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [t, cities, popularRoutes, operators] = await Promise.all([
    getTranslations("home"),
    getCities(),
    getPopularRoutes(),
    getOperators(),
  ]);

  const today = getTodayISO();

  const whyItems = [
    { icon: Armchair, title: t("why1Title"), desc: t("why1Desc") },
    { icon: DeviceMobile, title: t("why2Title"), desc: t("why2Desc") },
    { icon: QrCode, title: t("why3Title"), desc: t("why3Desc") },
    { icon: ArrowsClockwise, title: t("why4Title"), desc: t("why4Desc") },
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
      {/* Hero Section with Bus Image & Blue Dim Overlay */}
      <section className="relative overflow-hidden bg-primary-950 pb-16 pt-10 text-white sm:pb-24 sm:pt-14 lg:pt-16">
        <Image
          src="/images/bus.png"
          alt="Intercity bus travel in Cameroon"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/88 via-[#1E37AB]/80 to-[#3563FF]/65"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
              <ShieldCheck size={14} weight="fill" aria-hidden="true" />
              Cameroon Intercity Bus Network
            </span>
            <h1 className="mt-3 font-heading text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
              {t("heroTitle")}
          </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-primary-100 sm:text-base">
              {t("heroSubtitle")}
            </p>
          </div>
        </div>
      </section>

      {/* Floating Search Card */}
      <section className="relative z-10 mx-auto -mt-10 w-full max-w-6xl px-4 sm:-mt-12 sm:px-6 lg:px-8">
        <SearchCard cities={cities} />
      </section>

      {/* Popular Routes */}
      <section
        id="popular-routes"
        className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6 lg:px-8"
      >
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {t("popularRoutesTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("popularRoutesSubtitle")}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {popularRoutes.map((route) => (
            <Link
              key={route.id}
              href={`/${locale}/search?from=${route.fromCityId}&to=${route.toCityId}&date=${today}&pax=1`}
              className="group flex flex-col justify-between rounded-lg border border-border bg-card p-4 shadow-xs transition-all hover:border-primary-300 hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-heading text-base font-bold text-foreground group-hover:text-primary-600 dark:group-hover:text-primary-400">
                    {route.fromCityName} → {route.toCityName}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {route.durationMinutes > 0
                      ? `${formatDuration(route.durationMinutes, locale)} · `
                      : ""}
                    {route.dailyDepartures} daily buses
                  </div>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-50 text-primary-600 transition-colors group-hover:bg-primary-500 group-hover:text-white dark:bg-primary-950/60 dark:text-primary-300">
                  <ArrowRight size={16} weight="bold" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-3.5 flex items-center justify-between border-t border-border pt-2.5">
                <span className="text-xs font-medium text-muted-foreground">
                  VIP & Standard
                </span>
                <span className="tabular-nums text-sm font-bold text-primary-600 dark:text-primary-400">
                  {t("fromPrice", {
                    price: formatXAF(route.fromPriceMinor, locale),
                  })}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Explore Destinations */}
      <ExploreDestinations cities={cities} />

      {/* Operators Strip */}
      <section
        id="operators"
        className="border-y border-border bg-neutral-50/70 py-10 dark:bg-neutral-950/50"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl">
              {t("operatorsTitle")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("operatorsSubtitle")}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {operators.map((op) => (
              <div
                key={op.id}
                className="flex flex-col items-center justify-center rounded-lg border border-border bg-card p-3.5 text-center shadow-xs"
              >
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-xs font-extrabold text-white"
                  style={{ backgroundColor: op.accentColor }}
                >
                  {op.shortName}
                </span>
                <div className="mt-2 text-xs font-bold text-foreground sm:text-sm">
                  {op.name}
                </div>
                <div className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Star size={12} weight="fill" className="text-amber-500" />
                  <span className="tabular-nums font-semibold text-foreground">
                    {op.rating}
                  </span>
                  <span>({op.reviewCount})</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Goyangi */}
      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-xl">
          <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl">
            {t("whyTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("whySubtitle")}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {whyItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-lg border border-border bg-card p-4 shadow-xs"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-300">
                  <Icon size={20} weight="duotone" aria-hidden="true" />
                </span>
                <h3 className="mt-3 font-heading text-sm font-bold text-foreground sm:text-base">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Download App Section with Phone Mockup */}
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

      {/* Reviews */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-12 pt-4 sm:px-6 lg:px-8">
        <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl">
          {t("reviewsTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("reviewsSubtitle")}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {reviews.map((rev) => (
            <div
              key={rev.name}
              className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 shadow-xs"
            >
              <div>
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} size={14} weight="fill" aria-hidden="true" />
                  ))}
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-foreground">
                  &ldquo;{rev.text}&rdquo;
                </p>
              </div>
              <div className="mt-3.5 border-t border-border pt-2.5 text-xs">
                <span className="font-bold text-foreground">{rev.name}</span>
                <span className="ml-2 text-muted-foreground">{rev.route}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* WhatsApp CTA */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-primary-100 bg-primary-50/70 p-5 dark:border-primary-900/50 dark:bg-primary-950/40 sm:flex-row sm:items-center sm:p-6">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground sm:text-xl">
              {t("whatsappCtaTitle")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("whatsappCtaSubtitle")}
            </p>
          </div>
          <a
            href="https://wa.me/237670000111?text=Hello%20Goyangi%2C%20I%20need%20help%20booking%20a%20bus%20ticket."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#15803D]"
          >
            <WhatsappLogo size={18} weight="fill" aria-hidden="true" />
            <span>{t("whatsappCtaButton")}</span>
          </a>
        </div>
      </section>
      </main>
  );
}
