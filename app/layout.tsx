import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Goyangi | Intercity Bus Booking in Cameroon",
  description:
    "Search, compare, and book intercity bus tickets across Cameroon. Pick your exact seat and pay with MTN MoMo, Orange Money, or card.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
