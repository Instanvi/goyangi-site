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
  locale: string,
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
