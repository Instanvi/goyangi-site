import type { MetadataRoute } from "next";
import { POPULAR_SEO_CORRIDORS, siteUrl } from "@/lib/seo";

const LOCALES = ["en", "fr"] as const;

const PUBLIC_PATHS = [
  { path: "", priority: 1, changeFrequency: "daily" as const },
  { path: "/routes", priority: 0.95, changeFrequency: "daily" as const },
  { path: "/search", priority: 0.85, changeFrequency: "daily" as const },
  { path: "/verify", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/help", priority: 0.75, changeFrequency: "monthly" as const },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" as const },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" as const },
] as const;

function languageAlternates(base: string, path: string) {
  return {
    languages: {
      en: `${base}/en${path}`,
      fr: `${base}/fr${path}`,
      "x-default": `${base}/en${path}`,
    },
  };
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();

  const pages = LOCALES.flatMap((locale) =>
    PUBLIC_PATHS.map(({ path, priority, changeFrequency }) => ({
      url: `${base}/${locale}${path}`,
      lastModified: now,
      changeFrequency,
      priority,
      alternates: languageAlternates(base, path),
    }))
  );

  // Clean, indexable corridor landing pages (no query-string URLs that clash with canonicals).
  const corridorPages = LOCALES.flatMap((locale) =>
    POPULAR_SEO_CORRIDORS.map((c) => {
      const path = `/routes/${c.slug}`;
      return {
        url: `${base}/${locale}${path}`,
        lastModified: now,
        changeFrequency: "daily" as const,
        priority: 0.9,
        alternates: languageAlternates(base, path),
      };
    })
  );

  return [...pages, ...corridorPages];
}
