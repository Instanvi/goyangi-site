import type { Metadata } from "next";

const DEFAULT_SITE_URL = "https://goyanki.cm";

export const SITE_NAME = "Goyanki";
export const SUPPORT_EMAIL = "support@goyanki.cm";
export const SUPPORT_PHONE = "+237699000222";
export const SOCIAL_PROFILES = [
  "https://www.facebook.com/goyanki",
  "https://www.instagram.com/goyanki",
  "https://x.com/goyanki",
] as const;

/** Absolute site origin (no trailing slash). */
export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL;
  return raw.replace(/\/$/, "");
}

function normalizePath(pathWithoutLocale: string): string {
  if (!pathWithoutLocale || pathWithoutLocale === "/") return "";
  return pathWithoutLocale.startsWith("/")
    ? pathWithoutLocale
    : `/${pathWithoutLocale}`;
}

/**
 * Canonical URL for `locale` plus `hreflang` alternates for en/fr and `x-default`.
 * `pathWithoutLocale` is the path after the locale segment (e.g. `/search`, `/`).
 */
export function localeAlternates(
  pathWithoutLocale: string,
  locale: string
): NonNullable<Metadata["alternates"]> {
  const base = siteUrl();
  const path = normalizePath(pathWithoutLocale);
  const enUrl = `${base}/en${path}`;
  const frUrl = `${base}/fr${path}`;
  return {
    canonical: locale === "fr" ? frUrl : enUrl,
    languages: {
      en: enUrl,
      fr: frUrl,
      "x-default": enUrl,
    },
  };
}

/** Build consistent page metadata with canonical, hreflang, OpenGraph, and Twitter tags. */
export function buildPageMetadata(input: {
  locale: string;
  path: string;
  title: string;
  absoluteTitle?: boolean;
  description: string;
  keywords?: string[];
  ogImagePath?: string;
  robots?: Metadata["robots"];
  alternates?: NonNullable<Metadata["alternates"]>;
}): Metadata {
  const base = siteUrl();
  const path = normalizePath(input.path);
  const isFr = input.locale === "fr";
  const url = `${base}/${isFr ? "fr" : "en"}${path}`;
  const ogImage = input.ogImagePath
    ? input.ogImagePath.startsWith("http")
      ? input.ogImagePath
      : `${base}${input.ogImagePath.startsWith("/") ? "" : "/"}${input.ogImagePath}`
    : `${base}/opengraph-image`;

  const socialTitle = input.absoluteTitle
    ? input.title
    : `${input.title} | ${SITE_NAME}`;

  return {
    title: input.absoluteTitle ? { absolute: input.title } : input.title,
    description: input.description,
    ...(input.keywords ? { keywords: input.keywords } : {}),
    ...(input.robots ? { robots: input.robots } : {}),
    alternates: input.alternates ?? localeAlternates(input.path, input.locale),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: socialTitle,
      description: input.description,
      url,
      locale: isFr ? "fr_CM" : "en_CM",
      alternateLocale: [isFr ? "en_CM" : "fr_CM"],
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: socialTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: input.description,
      images: [ogImage],
    },
  };
}

/** Safe JSON for embedding in a `<script type="application/ld+json">` tag. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Schema.org BreadcrumbList helper. */
export function breadcrumbJsonLd(
  items: Array<{ name: string; url: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** High-intent Cameroon bus booking keywords (EN). */
export const SEO_KEYWORDS_EN = [
  "bus ticket Cameroon",
  "book bus Cameroon",
  "intercity bus Cameroon",
  "online bus booking Cameroon",
  "cheap bus tickets Cameroon",
  "Douala to Yaoundé bus",
  "Yaoundé to Douala bus",
  "bus Douala Yaoundé",
  "bus ticket Douala",
  "bus ticket Yaoundé",
  "bus to Bafoussam",
  "bus to Bamenda",
  "bus to Kribi",
  "bus to Buea",
  "bus to Limbe",
  "bus to Ngaoundéré",
  "bus to Garoua",
  "bus to Maroua",
  "bus to Bertoua",
  "VIP bus Cameroon",
  "MTN MoMo bus ticket",
  "Orange Money bus booking",
  "reserve bus seat Cameroon",
  "QR bus ticket Cameroon",
  "Goyanki",
] as const;

/** High-intent Cameroon bus booking keywords (FR). */
export const SEO_KEYWORDS_FR = [
  "billet de bus Cameroun",
  "réserver bus Cameroun",
  "bus interurbain Cameroun",
  "réservation bus en ligne Cameroun",
  "billet bus pas cher Cameroun",
  "bus Douala Yaoundé",
  "bus Yaoundé Douala",
  "billet bus Douala",
  "billet bus Yaoundé",
  "bus Bafoussam",
  "bus Bamenda",
  "bus Kribi",
  "bus Buea",
  "bus Limbé",
  "bus Ngaoundéré",
  "bus Garoua",
  "bus Maroua",
  "bus Bertoua",
  "bus VIP Cameroun",
  "billet bus MTN MoMo",
  "payer bus Orange Money",
  "choisir siège bus Cameroun",
  "e-billet bus QR Cameroun",
  "Goyanki",
] as const;

export function seoKeywords(locale: string): string[] {
  return [...(locale === "fr" ? SEO_KEYWORDS_FR : SEO_KEYWORDS_EN)];
}

export interface SeoCorridor {
  slug: string;
  from: string;
  to: string;
  fromName: string;
  toName: string;
  distanceKm: number;
  typicalDuration: string;
  regionLabelEn: string;
  regionLabelFr: string;
}

/** Most-searched Cameroon intercity corridors for clean SEO landing pages + sitemap. */
export const POPULAR_SEO_CORRIDORS: readonly SeoCorridor[] = [
  {
    slug: "douala-to-yaounde",
    from: "douala",
    to: "yaounde",
    fromName: "Douala",
    toName: "Yaoundé",
    distanceKm: 240,
    typicalDuration: "4–5h",
    regionLabelEn: "Littoral → Centre",
    regionLabelFr: "Littoral → Centre",
  },
  {
    slug: "yaounde-to-douala",
    from: "yaounde",
    to: "douala",
    fromName: "Yaoundé",
    toName: "Douala",
    distanceKm: 240,
    typicalDuration: "4–5h",
    regionLabelEn: "Centre → Littoral",
    regionLabelFr: "Centre → Littoral",
  },
  {
    slug: "douala-to-bafoussam",
    from: "douala",
    to: "bafoussam",
    fromName: "Douala",
    toName: "Bafoussam",
    distanceKm: 270,
    typicalDuration: "5–6h",
    regionLabelEn: "Littoral → West",
    regionLabelFr: "Littoral → Ouest",
  },
  {
    slug: "yaounde-to-bafoussam",
    from: "yaounde",
    to: "bafoussam",
    fromName: "Yaoundé",
    toName: "Bafoussam",
    distanceKm: 295,
    typicalDuration: "5–6h",
    regionLabelEn: "Centre → West",
    regionLabelFr: "Centre → Ouest",
  },
  {
    slug: "douala-to-bamenda",
    from: "douala",
    to: "bamenda",
    fromName: "Douala",
    toName: "Bamenda",
    distanceKm: 350,
    typicalDuration: "6–8h",
    regionLabelEn: "Littoral → North-West",
    regionLabelFr: "Littoral → Nord-Ouest",
  },
  {
    slug: "yaounde-to-bamenda",
    from: "yaounde",
    to: "bamenda",
    fromName: "Yaoundé",
    toName: "Bamenda",
    distanceKm: 365,
    typicalDuration: "7–8h",
    regionLabelEn: "Centre → North-West",
    regionLabelFr: "Centre → Nord-Ouest",
  },
  {
    slug: "douala-to-kribi",
    from: "douala",
    to: "kribi",
    fromName: "Douala",
    toName: "Kribi",
    distanceKm: 175,
    typicalDuration: "3–4h",
    regionLabelEn: "Littoral → South",
    regionLabelFr: "Littoral → Sud",
  },
  {
    slug: "kribi-to-douala",
    from: "kribi",
    to: "douala",
    fromName: "Kribi",
    toName: "Douala",
    distanceKm: 175,
    typicalDuration: "3–4h",
    regionLabelEn: "South → Littoral",
    regionLabelFr: "Sud → Littoral",
  },
  {
    slug: "yaounde-to-kribi",
    from: "yaounde",
    to: "kribi",
    fromName: "Yaoundé",
    toName: "Kribi",
    distanceKm: 280,
    typicalDuration: "4–5h",
    regionLabelEn: "Centre → South",
    regionLabelFr: "Centre → Sud",
  },
  {
    slug: "douala-to-buea",
    from: "douala",
    to: "buea",
    fromName: "Douala",
    toName: "Buea",
    distanceKm: 75,
    typicalDuration: "1.5–2h",
    regionLabelEn: "Littoral → South-West",
    regionLabelFr: "Littoral → Sud-Ouest",
  },
  {
    slug: "buea-to-douala",
    from: "buea",
    to: "douala",
    fromName: "Buea",
    toName: "Douala",
    distanceKm: 75,
    typicalDuration: "1.5–2h",
    regionLabelEn: "South-West → Littoral",
    regionLabelFr: "Sud-Ouest → Littoral",
  },
  {
    slug: "douala-to-limbe",
    from: "douala",
    to: "limbe",
    fromName: "Douala",
    toName: "Limbe",
    distanceKm: 75,
    typicalDuration: "1.5–2h",
    regionLabelEn: "Littoral → South-West",
    regionLabelFr: "Littoral → Sud-Ouest",
  },
  {
    slug: "limbe-to-douala",
    from: "limbe",
    to: "douala",
    fromName: "Limbe",
    toName: "Douala",
    distanceKm: 75,
    typicalDuration: "1.5–2h",
    regionLabelEn: "South-West → Littoral",
    regionLabelFr: "Sud-Ouest → Littoral",
  },
  {
    slug: "yaounde-to-ngaoundere",
    from: "yaounde",
    to: "ngaoundere",
    fromName: "Yaoundé",
    toName: "Ngaoundéré",
    distanceKm: 625,
    typicalDuration: "10–12h",
    regionLabelEn: "Centre → Adamawa",
    regionLabelFr: "Centre → Adamaoua",
  },
  {
    slug: "yaounde-to-garoua",
    from: "yaounde",
    to: "garoua",
    fromName: "Yaoundé",
    toName: "Garoua",
    distanceKm: 910,
    typicalDuration: "14–16h",
    regionLabelEn: "Centre → North",
    regionLabelFr: "Centre → Nord",
  },
  {
    slug: "yaounde-to-bertoua",
    from: "yaounde",
    to: "bertoua",
    fromName: "Yaoundé",
    toName: "Bertoua",
    distanceKm: 340,
    typicalDuration: "5–6h",
    regionLabelEn: "Centre → East",
    regionLabelFr: "Centre → Est",
  },
  {
    slug: "yaounde-to-ebolowa",
    from: "yaounde",
    to: "ebolowa",
    fromName: "Yaoundé",
    toName: "Ebolowa",
    distanceKm: 165,
    typicalDuration: "3h",
    regionLabelEn: "Centre → South",
    regionLabelFr: "Centre → Sud",
  },
  {
    slug: "douala-to-ebolowa",
    from: "douala",
    to: "ebolowa",
    fromName: "Douala",
    toName: "Ebolowa",
    distanceKm: 310,
    typicalDuration: "5–6h",
    regionLabelEn: "Littoral → South",
    regionLabelFr: "Littoral → Sud",
  },
  {
    slug: "ngaoundere-to-garoua",
    from: "ngaoundere",
    to: "garoua",
    fromName: "Ngaoundéré",
    toName: "Garoua",
    distanceKm: 280,
    typicalDuration: "4–5h",
    regionLabelEn: "Adamawa → North",
    regionLabelFr: "Adamaoua → Nord",
  },
  {
    slug: "garoua-to-maroua",
    from: "garoua",
    to: "maroua",
    fromName: "Garoua",
    toName: "Maroua",
    distanceKm: 210,
    typicalDuration: "3–4h",
    regionLabelEn: "North → Far North",
    regionLabelFr: "Nord → Extrême-Nord",
  },
];

export function findSeoCorridorBySlug(slug: string): SeoCorridor | undefined {
  const normalized = slug.trim().toLowerCase();
  return POPULAR_SEO_CORRIDORS.find((c) => c.slug === normalized);
}

export function findSeoCorridorByPair(
  fromSlug?: string | null,
  toSlug?: string | null
): SeoCorridor | undefined {
  if (!fromSlug || !toSlug) return undefined;
  const f = fromSlug.trim().toLowerCase();
  const t = toSlug.trim().toLowerCase();
  return POPULAR_SEO_CORRIDORS.find((c) => c.from === f && c.to === t);
}

const DESTINATION_IMAGES: Record<string, string> = {
  bafoussam: "/images/destinations/bafoussam.jpg",
  bamenda: "/images/destinations/bamenda.jpg",
  bertoua: "/images/destinations/bertoua.jpg",
  buea: "/towns/buea.jpeg",
  douala: "/images/destinations/douala.jpg",
  garoua: "/images/destinations/garoua.jpg",
  kribi: "/images/destinations/kribi.jpg",
  limbe: "/images/destinations/limbe.jpg",
  maroua: "/images/destinations/maroua.jpg",
  ngaoundere: "/images/destinations/ngaoundere.jpg",
  yaounde: "/images/destinations/yaounde.jpg",
};

export function destinationImageForCity(citySlug: string): string {
  return (
    DESTINATION_IMAGES[citySlug.trim().toLowerCase()] ??
    "/images/destinations/default.jpg"
  );
}

export function homeSeoCopy(locale: string): {
  title: string;
  description: string;
} {
  if (locale === "fr") {
    return {
      title:
        "Goyanki | Billet de bus Cameroun — Douala, Yaoundé, Bafoussam",
      description:
        "Réservez vos billets de bus interurbains au Cameroun en ligne. Douala–Yaoundé, Bafoussam, Bamenda, Kribi. Choisissez votre siège, payez MTN MoMo ou Orange Money, embarquez avec un QR.",
    };
  }
  return {
    title:
      "Goyanki | Bus Tickets Cameroon — Douala, Yaoundé & More",
    description:
      "Book intercity bus tickets in Cameroon online. Douala–Yaoundé, Bafoussam, Bamenda, Kribi. Pick your seat, pay with MTN MoMo or Orange Money, board with a QR e-ticket.",
  };
}

export function searchSeoCopy(
  locale: string,
  route?: { fromName: string; toName: string; date?: string }
): { title: string; description: string } {
  if (route) {
    const pair = `${route.fromName} → ${route.toName}`;
    if (locale === "fr") {
      return {
        title: route.date
          ? `Bus ${pair} le ${route.date} | Billet en ligne`
          : `Bus ${pair} | Horaires et billet en ligne`,
        description: `Comparez les horaires et prix de bus ${route.fromName}–${route.toName} au Cameroun. Réservez votre siège, payez MTN MoMo ou Orange Money sur Goyanki.`,
      };
    }
    return {
      title: route.date
        ? `${pair} Bus on ${route.date} | Book Online`
        : `${pair} Bus Tickets | Schedules & Fares`,
      description: `Compare ${route.fromName} to ${route.toName} bus schedules and fares in Cameroon. Pick your seat and pay with MTN MoMo or Orange Money on Goyanki.`,
    };
  }

  if (locale === "fr") {
    return {
      title: "Rechercher un bus au Cameroun | Horaires et prix",
      description:
        "Comparez les bus interurbains au Cameroun : Douala, Yaoundé, Bafoussam, Bamenda. Choisissez votre siège et payez MTN MoMo ou Orange Money.",
    };
  }
  return {
    title: "Search Buses in Cameroon | Schedules & Prices",
    description:
      "Compare intercity buses across Cameroon: Douala, Yaoundé, Bafoussam, Bamenda. Pick your seat and pay with MTN MoMo or Orange Money.",
  };
}

export function routesSeoCopy(locale: string): {
  title: string;
  description: string;
} {
  if (locale === "fr") {
    return {
      title: "Itinéraires de bus Cameroun | Douala Yaoundé et plus",
      description:
        "Tous les corridors de bus populaires au Cameroun : Douala–Yaoundé, Bafoussam, Bamenda, Kribi. Comparez les tarifs XAF et réservez en ligne.",
    };
  }
  return {
    title: "Cameroon Bus Routes | Douala Yaoundé & Corridors",
    description:
      "Popular intercity bus routes in Cameroon: Douala–Yaoundé, Bafoussam, Bamenda, Kribi. Compare XAF fares and book seats online.",
  };
}

export function corridorSeoCopy(
  locale: string,
  corridor: SeoCorridor
): { title: string; description: string } {
  if (locale === "fr") {
    return {
      title: `Bus ${corridor.fromName} → ${corridor.toName} | Horaires, Prix & Réservation`,
      description: `Réservez votre billet de bus ${corridor.fromName}–${corridor.toName} (~${corridor.distanceKm} km, ${corridor.typicalDuration}). Comparez les agences VIP et Standard, choisissez votre siège et payez MTN MoMo ou Orange Money sur Goyanki.`,
    };
  }
  return {
    title: `${corridor.fromName} to ${corridor.toName} Bus Tickets | Schedules & Prices`,
    description: `Book ${corridor.fromName} to ${corridor.toName} bus tickets (~${corridor.distanceKm} km, ${corridor.typicalDuration}). Compare VIP & Standard agencies, pick your seat, and pay with MTN MoMo or Orange Money on Goyanki.`,
  };
}

export function operatorsSeoCopy(locale: string): {
  title: string;
  description: string;
} {
  if (locale === "fr") {
    return {
      title: "Compagnies de bus Cameroun | Agences partenaires",
      description:
        "Réservez auprès d’agences de bus vérifiées au Cameroun. Départs VIP et Standard, sièges en temps réel, paiement MoMo.",
    };
  }
  return {
    title: "Cameroon Bus Operators | Partner Agencies",
    description:
      "Book with verified Cameroon bus agencies. VIP and Standard departures, live seats, MTN MoMo and Orange Money payment.",
  };
}
