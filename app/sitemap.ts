import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

const LOCALES = ["en", "fr"] as const;

const PUBLIC_PATHS = [
  "",
  "/search",
  "/routes",
  "/operators",
  "/help",
  "/privacy",
  "/terms",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();

  return LOCALES.flatMap((locale) =>
    PUBLIC_PATHS.map((path) => ({
      url: `${base}/${locale}${path}`,
      lastModified: new Date(),
      changeFrequency: path === "" || path === "/search" ? "daily" : "weekly",
      priority: path === "" ? 1 : path === "/search" ? 0.9 : 0.7,
    })),
  );
}
