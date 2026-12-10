import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Goyangi Ferry Services - Luxury Water Transportation",
  description: "Professional ferry and yacht charter services. Book your water transportation experience today.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
