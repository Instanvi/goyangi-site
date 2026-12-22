import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { Instrument_Sans, Inter } from "next/font/google";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import "../globals.css";
import { Providers } from "@/components/layout/Providers";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { BottomTabBar } from "@/components/layout/BottomTabBar";
import { LocaleFooter } from "@/components/layout/LocaleFooter";
import { AuthModal } from "@/components/auth/AuthModal";

/** Same body font as laravel.com — variable Instrument Sans, light optical feel. */
const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-instrument-sans",
  display: "swap",
  adjustFontFallback: true,
});

/** Dates only: Inter's figures stay clear at small sizes. */
const inter = Inter({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-inter",
  display: "swap",
});

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as "en" | "fr")) {
    notFound();
  }

  // Only messages block the shell — popular routes stream in the footer.
  const messages = await getMessages();

  return (
    <html lang={locale} className={`${instrumentSans.variable} ${inter.variable}`} suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${instrumentSans.className} flex min-h-dvh flex-col bg-background font-sans font-normal text-foreground antialiased`}
      >
        <NextIntlClientProvider messages={messages}>
          <Providers>
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <LocaleFooter locale={locale} />
            <BottomTabBar />
            <AuthModal />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
