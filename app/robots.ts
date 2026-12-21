import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

const LOCALES = ["en", "fr"] as const;

const ALLOW_PATHS = [
  "/",
  "/search",
  "/routes",
  "/verify",
  "/help",
  "/privacy",
  "/terms",
] as const;

const DISALLOW_PATHS = [
  "/account",
  "/booking",
  "/manage",
  "/login",
  "/showcase",
] as const;

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: LOCALES.flatMap((locale) =>
        ALLOW_PATHS.map((path) =>
          path === "/" ? `/${locale}` : `/${locale}${path}`,
        ),
      ),
      disallow: [
        "/api/",
        ...LOCALES.flatMap((locale) =>
          DISALLOW_PATHS.map((path) => `/${locale}${path}`),
        ),
      ],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
