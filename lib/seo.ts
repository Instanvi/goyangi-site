import type { Metadata } from "next";

const DEFAULT_SITE_URL = "https://goyanki.cm";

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
 * Canonical URL for `locale` plus `hreflang` alternates for en/fr.
 * `pathWithoutLocale` is the path after the locale segment (e.g. `/search`, `/`).
 */
export function localeAlternates(
  pathWithoutLocale: string,
  locale: string
): NonNullable<Metadata["alternates"]> {
  const base = siteUrl();
  const path = normalizePath(pathWithoutLocale);
  return {
    canonical: `${base}/${locale}${path}`,
    languages: {
      en: `${base}/en${path}`,
      fr: `${base}/fr${path}`,
    },
  };
}

/** Safe JSON for embedding in a `<script type="application/ld+json">` tag. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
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

/** Most-searched corridors for sitemap + metadata. Slugs match common URL usage. */
export const POPULAR_SEO_CORRIDORS = [
  { from: "douala", to: "yaounde", fromName: "Douala", toName: "Yaoundé" },
  { from: "yaounde", to: "douala", fromName: "Yaoundé", toName: "Douala" },
  { from: "douala", to: "bafoussam", fromName: "Douala", toName: "Bafoussam" },
  { from: "yaounde", to: "bafoussam", fromName: "Yaoundé", toName: "Bafoussam" },
  { from: "douala", to: "bamenda", fromName: "Douala", toName: "Bamenda" },
  { from: "yaounde", to: "bamenda", fromName: "Yaoundé", toName: "Bamenda" },
  { from: "douala", to: "kribi", fromName: "Douala", toName: "Kribi" },
  { from: "douala", to: "buea", fromName: "Douala", toName: "Buea" },
  { from: "douala", to: "limbe", fromName: "Douala", toName: "Limbe" },
  { from: "yaounde", to: "ngaoundere", fromName: "Yaoundé", toName: "Ngaoundéré" },
  { from: "yaounde", to: "garoua", fromName: "Yaoundé", toName: "Garoua" },
  { from: "douala", to: "ebolowa", fromName: "Douala", toName: "Ebolowa" },
] as const;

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
