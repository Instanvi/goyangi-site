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
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-500 to-primary-700 pb-20 pt-10 text-white sm:pb-24 sm:pt-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
              <ShieldCheck size={14} weight="fill" aria-hidden="true" />
              Cameroon Intercity Bus Network
            </span>
            <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              {t("heroTitle")}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-primary-100 sm:text-lg">
              {t("heroSubtitle")}
            </p>
          </div>
        </div>
      </section>

      {/* Floating Search Card */}
      <section className="relative z-10 mx-auto -mt-12 w-full max-w-7xl px-4 sm:-mt-14 sm:px-6 lg:px-8">
        <SearchCard cities={cities} />
      </section>

      {/* Popular Routes */}
      <section
        id="popular-routes"
        className="mx-auto w-full max-w-7xl px-4 pt-14 sm:px-6 lg:px-8"
      >
        <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t("popularRoutesTitle")}
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
          {t("popularRoutesSubtitle")}
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {popularRoutes.map((route) => (
            <Link
              key={route.id}
              href={`/${locale}/search?from=${route.fromCityId}&to=${route.toCityId}&date=${today}&pax=1`}
              className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs transition-all hover:border-primary-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-heading text-lg font-bold text-foreground group-hover:text-primary-600 dark:group-hover:text-primary-400">
                    {route.fromCityName} → {route.toCityName}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {formatDuration(route.durationMinutes, locale)} ·{" "}
                    {route.dailyDepartures} daily buses
                  </div>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 transition-colors group-hover:bg-primary-500 group-hover:text-white dark:bg-primary-950/60 dark:text-primary-300">
                  <ArrowRight size={18} weight="bold" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <span className="text-xs font-medium text-muted-foreground">
                  VIP & Standard
                </span>
                <span className="tabular-nums text-sm font-bold text-primary-600 dark:text-primary-400">
                  {t("fromPrice", {
                    price: formatXAF(route.fromPriceXAF, locale),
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
        className="border-y border-border bg-neutral-50/70 py-12 dark:bg-neutral-950/50"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-heading text-2xl font-bold text-foreground">
              {t("operatorsTitle")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("operatorsSubtitle")}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {operators.map((op) => (
              <div
                key={op.id}
                className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-4 text-center shadow-xs"
              >
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-extrabold text-white"
                  style={{ backgroundColor: op.accentColor }}
                >
                  {op.shortName}
                </span>
                <div className="mt-2.5 text-sm font-bold text-foreground">
                  {op.name}
                </div>
                <div className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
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

      {/* Why Bayline */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-xl">
          <h2 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
            {t("whyTitle")}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
            {t("whySubtitle")}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {whyItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-border bg-card p-5 shadow-xs"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-300">
                  <Icon size={24} weight="duotone" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-heading text-base font-bold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Reviews */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <h2 className="font-heading text-2xl font-bold text-foreground">
          {t("reviewsTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("reviewsSubtitle")}
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {reviews.map((rev) => (
            <div
              key={rev.name}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} size={15} weight="fill" aria-hidden="true" />
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-foreground">
                  &ldquo;{rev.text}&rdquo;
                </p>
              </div>
              <div className="mt-4 border-t border-border pt-3 text-xs">
                <span className="font-bold text-foreground">{rev.name}</span>
                <span className="ml-2 text-muted-foreground">{rev.route}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* WhatsApp CTA */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-primary-50 p-6 dark:bg-primary-950/40 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl">
              {t("whatsappCtaTitle")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("whatsappCtaSubtitle")}
            </p>
          </div>
          <a
            href="https://wa.me/237670000111?text=Hello%20Bayline%2C%20I%20need%20help%20booking%20a%20bus%20ticket."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#15803D]"
          >
            <WhatsappLogo size={20} weight="fill" aria-hidden="true" />
            <span>{t("whatsappCtaButton")}</span>
          </a>
        </div>
      </section>
    </main>
  );
}
