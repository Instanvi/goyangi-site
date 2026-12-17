import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://goyanki.cm"),
  title: {
    default: "Goyanki | Intercity Bus Booking in Cameroon",
    template: "%s | Goyanki",
  },
  description:
    "Search, compare, and book intercity bus tickets across Cameroon. Pick your exact seat and pay with MTN MoMo, Orange Money, or card.",
  openGraph: {
    type: "website",
    locale: "en_CM",
    siteName: "Goyanki",
    title: "Goyanki | Intercity Bus Booking in Cameroon",
    description:
      "Search, compare, and book intercity bus tickets across Cameroon.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Goyanki | Intercity Bus Booking in Cameroon",
    description:
      "Search, compare, and book intercity bus tickets across Cameroon.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
