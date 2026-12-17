import type { MetadataRoute } from "next";
import { POPULAR_SEO_CORRIDORS, siteUrl } from "@/lib/seo";

const LOCALES = ["en", "fr"] as const;

const PUBLIC_PATHS = [
  { path: "", priority: 1, changeFrequency: "daily" as const },
  { path: "/search", priority: 0.95, changeFrequency: "daily" as const },
  { path: "/routes", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/operators", priority: 0.85, changeFrequency: "weekly" as const },
  { path: "/help", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" as const },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" as const },
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();

  const pages = LOCALES.flatMap((locale) =>
    PUBLIC_PATHS.map(({ path, priority, changeFrequency }) => ({
      url: `${base}/${locale}${path}`,
      lastModified: now,
      changeFrequency,
      priority,
    }))
  );

  const corridorPages = LOCALES.flatMap((locale) =>
    POPULAR_SEO_CORRIDORS.map((c) => ({
      url: `${base}/${locale}/search?from=${encodeURIComponent(c.from)}&to=${encodeURIComponent(c.to)}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.9,
    }))
  );

  return [...pages, ...corridorPages];
}
