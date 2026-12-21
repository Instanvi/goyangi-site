import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ArrowsLeftRight,
  CalendarCheck,
  CheckCircle,
  Clock,
  MapPin,
  QrCode,
  Seat,
  Wallet,
} from "@phosphor-icons/react/dist/ssr";
import { Accordion } from "@/components/ui/faq-accordion";
import { routing } from "@/i18n/routing";
import {
  POPULAR_SEO_CORRIDORS,
  breadcrumbJsonLd,
  buildPageMetadata,
  corridorSeoCopy,
  destinationImageForCity,
  findSeoCorridorByPair,
  findSeoCorridorBySlug,
  jsonLdScript,
  seoKeywords,
  siteUrl,
} from "@/lib/seo";

export const revalidate = 3600;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    POPULAR_SEO_CORRIDORS.map((corridor) => ({
      locale,
      slug: corridor.slug,
    }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const corridor = findSeoCorridorBySlug(slug);
  if (!corridor) {
    return { robots: { index: false, follow: false } };
  }

  const copy = corridorSeoCopy(locale, corridor);
  const isFr = locale === "fr";
  const keywords = [
    ...seoKeywords(locale),
    `${corridor.fromName} ${corridor.toName} bus`,
    `bus ${corridor.fromName} ${corridor.toName}`,
    isFr
      ? `billet de bus ${corridor.fromName} ${corridor.toName}`
      : `${corridor.fromName} to ${corridor.toName} bus ticket`,
    isFr
      ? `horaires bus ${corridor.fromName} ${corridor.toName}`
      : `${corridor.fromName} to ${corridor.toName} bus schedule`,
  ];

  return buildPageMetadata({
    locale,
    path: `/routes/${corridor.slug}`,
    title: copy.title,
    description: copy.description,
    keywords,
    ogImagePath: destinationImageForCity(corridor.to),
  });
}

export default async function CorridorRoutePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const corridor = findSeoCorridorBySlug(slug);
  if (!corridor) {
    notFound();
  }

  const isFr = locale === "fr";
  const base = siteUrl();
  const pageUrl = `${base}/${isFr ? "fr" : "en"}/routes/${corridor.slug}`;
  const searchHref = `/${locale}/search?from=${encodeURIComponent(corridor.from)}&to=${encodeURIComponent(corridor.to)}`;
  const reverse = findSeoCorridorByPair(corridor.to, corridor.from);
  const heroImage = destinationImageForCity(corridor.to);

  const related = POPULAR_SEO_CORRIDORS.filter(
    (c) =>
      c.slug !== corridor.slug &&
      c.slug !== reverse?.slug &&
      (c.from === corridor.from ||
        c.to === corridor.to ||
        c.from === corridor.to ||
        c.to === corridor.from)
  ).slice(0, 6);

  const faqs = isFr
    ? [
        {
          title: `Combien de temps dure le trajet en bus de ${corridor.fromName} à ${corridor.toName} ?`,
          content: `Le trajet interurbain ${corridor.fromName}–${corridor.toName} couvre environ ${corridor.distanceKm} km et dure généralement ${corridor.typicalDuration} selon la circulation, la météo et l'agence choisie (VIP ou Standard).`,
        },
        {
          title: `Comment réserver un billet de bus ${corridor.fromName} → ${corridor.toName} sur Goyanki ?`,
          content: `Cliquez sur « Voir les départs en direct », choisissez votre date et votre agence, sélectionnez votre siège sur le plan interactif, puis payez avec MTN MoMo, Orange Money ou carte pour recevoir instantanément votre e-billet QR.`,
        },
        {
          title: `Puis-je payer mon billet ${corridor.fromName}–${corridor.toName} avec MTN MoMo ou Orange Money ?`,
          content: `Oui. Tous les billets achetés en ligne sur Goyanki acceptent MTN Mobile Money et Orange Money en XAF. Les frais totaux sont affichés avant le paiement sans frais cachés.`,
        },
        {
          title: `Quelle est la différence entre une réservation et un achat immédiat ?`,
          content: `Un achat immédiat (« Booking ») confirme votre billet QR tout de suite après le paiement complet. Une réservation (« Reservation ») bloque votre siège avec un dépôt lorsque la gare de départ est hors ligne, et vous payez le solde avant l'expiration du maintien.`,
        },
      ]
    : [
        {
          title: `How long is the bus ride from ${corridor.fromName} to ${corridor.toName}?`,
          content: `The ${corridor.fromName} to ${corridor.toName} intercity corridor covers about ${corridor.distanceKm} km and typically takes ${corridor.typicalDuration}, depending on traffic, weather, and whether you book a VIP or Standard coach.`,
        },
        {
          title: `How do I book a ${corridor.fromName} to ${corridor.toName} bus ticket on Goyanki?`,
          content: `Click "See live departures", pick your travel date and preferred operator, select your exact seat on the interactive seat map, and pay with MTN MoMo, Orange Money, or card to receive an instant QR e-ticket.`,
        },
        {
          title: `Can I pay for ${corridor.fromName}–${corridor.toName} buses with MTN MoMo or Orange Money?`,
          content: `Yes. Goyanki supports MTN Mobile Money and Orange Money in XAF. Every fare and fee is shown clearly at checkout with no hidden charges.`,
        },
        {
          title: `What is the difference between a Booking and a Reservation on this route?`,
          content: `A Booking confirms your QR ticket immediately when you pay the full fare. A Reservation holds your seat with a deposit (available when the departure station is offline) so you can pay the remaining balance before the hold expires.`,
        },
      ];

  const breadcrumbLd = breadcrumbJsonLd([
    { name: isFr ? "Accueil" : "Home", url: `${base}/${locale}` },
    { name: isFr ? "Itinéraires" : "Routes", url: `${base}/${locale}/routes` },
    {
      name: `${corridor.fromName} → ${corridor.toName}`,
      url: pageUrl,
    },
  ]);

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.title,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.content,
      },
    })),
  };

  const serviceLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: isFr
      ? `Bus ${corridor.fromName} à ${corridor.toName}`
      : `${corridor.fromName} to ${corridor.toName} Bus Ticket Booking`,
    description: corridorSeoCopy(locale, corridor).description,
    url: pageUrl,
    provider: {
      "@type": "Organization",
      name: "Goyanki",
      url: base,
    },
    areaServed: [
      { "@type": "City", name: corridor.fromName, addressCountry: "CM" },
      { "@type": "City", name: corridor.toName, addressCountry: "CM" },
    ],
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "XAF",
      availability: "https://schema.org/InStock",
      url: `${base}${searchHref}`,
    },
  };

  const highlights = isFr
    ? [
        {
          Icon: Seat,
          title: "Plan des sièges en direct",
          desc: "Choisissez votre place fenêtre ou couloir en VIP (2x2) ou Standard (2x3) avant de payer.",
        },
        {
          Icon: Wallet,
          title: "MTN MoMo & Orange Money",
          desc: "Payez en XAF depuis votre téléphone en quelques secondes sans file d'attente à la gare.",
        },
        {
          Icon: QrCode,
          title: "E-billet QR instantané",
          desc: "Présentez simplement votre code QR le jour du départ pour embarquer rapidement.",
        },
        {
          Icon: CalendarCheck,
          title: "Achat ou réservation",
          desc: "Payez tout de suite pour confirmer instantanément ou bloquez votre siège sur les lignes éligibles.",
        },
      ]
    : [
        {
          Icon: Seat,
          title: "Live seat selection",
          desc: "Choose your exact window or aisle seat on VIP (2x2) or Standard (2x3) coaches before paying.",
        },
        {
          Icon: Wallet,
          title: "MTN MoMo & Orange Money",
          desc: "Pay in XAF directly from your phone in seconds without queuing at the station counter.",
        },
        {
          Icon: QrCode,
          title: "Instant QR e-ticket",
          desc: "Show your QR code on your phone on travel day for fast, verified boarding.",
        },
        {
          Icon: CalendarCheck,
          title: "Booking or reservation",
          desc: "Pay now for instant confirmation, or reserve a seat on eligible departures and pay later.",
        },
      ];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(faqLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(serviceLd) }}
      />

      <nav
        aria-label={isFr ? "Fil d'Ariane" : "Breadcrumb"}
        className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link href={`/${locale}`} className="hover:text-foreground">
          {isFr ? "Accueil" : "Home"}
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/${locale}/routes`} className="hover:text-foreground">
          {isFr ? "Itinéraires" : "Routes"}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground">
          {corridor.fromName} → {corridor.toName}
        </span>
      </nav>

      {/* Hero banner */}
      <section className="relative overflow-hidden rounded-xl border border-border bg-primary-950 text-white shadow-sm">
        <Image
          src={heroImage}
          alt={
            isFr
              ? `${corridor.toName}, destination de bus depuis ${corridor.fromName} au Cameroun`
              : `${corridor.toName}, Cameroon bus destination from ${corridor.fromName}`
          }
          fill
          priority
          sizes="(max-width: 1152px) 100vw, 1152px"
          className="object-cover object-center opacity-50"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#1a0505]/92 via-[#6E0808]/75 to-[#1a0505]/45"
          aria-hidden="true"
        />
        <div className="relative z-10 p-6 sm:p-10">
          <p className="text-xs font-medium uppercase tracking-wider text-primary-100">
            {isFr ? corridor.regionLabelFr : corridor.regionLabelEn}
          </p>
          <h1 className="mt-2 font-heading text-2xl font-medium tracking-tight sm:text-4xl">
            {isFr
              ? `Bus ${corridor.fromName} → ${corridor.toName}`
              : `${corridor.fromName} to ${corridor.toName} Bus Tickets`}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
            {corridorSeoCopy(locale, corridor).description}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-medium text-white/90 sm:text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur-xs">
              <MapPin size={15} weight="fill" aria-hidden="true" />
              ~{corridor.distanceKm} km
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur-xs">
              <Clock size={15} weight="fill" aria-hidden="true" />
              {corridor.typicalDuration}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur-xs">
              <CheckCircle size={15} weight="fill" aria-hidden="true" />
              {isFr ? "MTN MoMo · Orange Money" : "MTN MoMo · Orange Money"}
            </span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={searchHref}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-medium text-primary-900 shadow-sm transition-colors hover:bg-primary-50"
            >
              <span>
                {isFr
                  ? "Voir les départs en direct"
                  : "See live departures"}
              </span>
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </Link>

            {reverse ? (
              <Link
                href={`/${locale}/routes/${reverse.slug}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-white/35 bg-white/10 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/20"
              >
                <ArrowsLeftRight size={16} aria-hidden="true" />
                <span>
                  {isFr ? "Retour : " : "Return: "}
                  {reverse.fromName} → {reverse.toName}
                </span>
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      {/* Route highlights */}
      <section className="mt-10">
        <h2 className="font-heading text-lg font-medium text-foreground sm:text-xl">
          {isFr
            ? `Pourquoi réserver ${corridor.fromName}–${corridor.toName} sur Goyanki ?`
            : `Why book ${corridor.fromName}–${corridor.toName} buses on Goyanki?`}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map(({ Icon, title, desc }) => (
            <article
              key={title}
              className="rounded-lg border border-border bg-card p-5 shadow-sm"
            >
              <Icon
                size={24}
                weight="duotone"
                className="text-primary-600 dark:text-primary-400"
                aria-hidden="true"
              />
              <h3 className="mt-3 text-sm font-medium text-foreground">
                {title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {desc}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Route FAQ */}
      <section className="mt-12">
        <h2 className="mb-4 font-heading text-lg font-medium text-foreground sm:text-xl">
          {isFr
            ? `Questions fréquentes : ${corridor.fromName} → ${corridor.toName}`
            : `Frequently asked questions: ${corridor.fromName} to ${corridor.toName}`}
        </h2>
        <Accordion items={faqs} />
      </section>

      {/* Related corridors */}
      {related.length > 0 ? (
        <section className="mt-12">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-heading text-lg font-medium text-foreground sm:text-xl">
              {isFr ? "Autres itinéraires populaires" : "Related bus routes"}
            </h2>
            <Link
              href={`/${locale}/routes`}
              className="text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
            >
              {isFr ? "Tous les itinéraires" : "All routes"}
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((c) => (
              <Link
                key={c.slug}
                href={`/${locale}/routes/${c.slug}`}
                className="group flex items-center justify-between rounded-lg border border-border bg-card p-4 shadow-sm transition-colors hover:border-primary-300"
              >
                <div>
                  <p className="text-sm font-medium text-foreground group-hover:text-primary-700 dark:group-hover:text-primary-300">
                    {c.fromName} → {c.toName}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    ~{c.distanceKm} km · {c.typicalDuration}
                  </p>
                </div>
                <ArrowRight
                  size={16}
                  className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary-600"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
