import type { Metadata } from "next";
import { SEO_KEYWORDS_EN, SEO_KEYWORDS_FR } from "@/lib/seo";
import "./globals.css";

const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL || "https://goyanki.cm";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default:
      "Goyanki | Bus Tickets Cameroon — Douala, Yaoundé & More",
    template: "%s | Goyanki",
  },
  description:
    "Book intercity bus tickets in Cameroon online. Douala–Yaoundé, Bafoussam, Bamenda, Kribi. Pick your seat, pay with MTN MoMo or Orange Money, board with a QR e-ticket.",
  keywords: [...SEO_KEYWORDS_EN, ...SEO_KEYWORDS_FR],
  applicationName: "Goyanki",
  category: "travel",
  openGraph: {
    type: "website",
    locale: "en_CM",
    alternateLocale: ["fr_CM"],
    siteName: "Goyanki",
    title: "Goyanki | Bus Tickets Cameroon — Douala, Yaoundé & More",
    description:
      "Book intercity bus tickets in Cameroon. Pick your seat, pay MTN MoMo or Orange Money, board with QR.",
    url: siteOrigin,
  },
  twitter: {
    card: "summary_large_image",
    title: "Goyanki | Bus Tickets Cameroon",
    description:
      "Douala–Yaoundé and more. Book buses online with MTN MoMo or Orange Money.",
  },
  other: {
    "geo.region": "CM",
    "geo.placename": "Cameroon",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
