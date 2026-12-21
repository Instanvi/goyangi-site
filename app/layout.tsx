import type { Metadata, Viewport } from "next";
import { SEO_KEYWORDS_EN, SEO_KEYWORDS_FR, SITE_NAME, siteUrl } from "@/lib/seo";
import "./globals.css";

const siteOrigin = siteUrl();
const googleVerification =
  process.env.GOOGLE_SITE_VERIFICATION ||
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
const bingVerification = process.env.BING_SITE_VERIFICATION;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#8B0D0D" },
    { media: "(prefers-color-scheme: dark)", color: "#1a0505" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: `${SITE_NAME} | Bus Tickets Cameroon — Douala, Yaoundé & More`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Book intercity bus tickets in Cameroon online. Douala–Yaoundé, Bafoussam, Bamenda, Kribi. Pick your seat, pay with MTN MoMo or Orange Money, board with a QR e-ticket.",
  keywords: [...SEO_KEYWORDS_EN, ...SEO_KEYWORDS_FR],
  applicationName: SITE_NAME,
  category: "travel",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  ...(googleVerification || bingVerification
    ? {
        verification: {
          ...(googleVerification ? { google: googleVerification } : {}),
          ...(bingVerification
            ? { other: { "msvalidate.01": bingVerification } }
            : {}),
        },
      }
    : {}),
  openGraph: {
    type: "website",
    locale: "en_CM",
    alternateLocale: ["fr_CM"],
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Bus Tickets Cameroon — Douala, Yaoundé & More`,
    description:
      "Book intercity bus tickets in Cameroon. Pick your seat, pay MTN MoMo or Orange Money, board with QR.",
    url: siteOrigin,
    images: [
      {
        url: `${siteOrigin}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — Book intercity buses across Cameroon`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | Bus Tickets Cameroon`,
    description:
      "Douala–Yaoundé and more. Book buses online with MTN MoMo or Orange Money.",
    images: [`${siteOrigin}/opengraph-image`],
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
