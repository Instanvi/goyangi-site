import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { Faculty_Glyphic, Inter, Lato } from "next/font/google";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import "../globals.css";
import { Providers } from "@/components/layout/Providers";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { BottomTabBar } from "@/components/layout/BottomTabBar";
import { SupportFab } from "@/features/support/components/support-fab";
import { LocaleFooter } from "@/components/layout/LocaleFooter";
import { AuthModal } from "@/components/auth/AuthModal";

/** Body copy. Lato has no variable axis, so load the weights the UI actually uses. */
const lato = Lato({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  variable: "--font-lato",
  display: "swap",
  adjustFontFallback: true,
});

/** Headings and titles. Faculty Glyphic ships a single regular weight. */
const facultyGlyphic = Faculty_Glyphic({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  variable: "--font-faculty-glyphic",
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
    <html lang={locale} className={`${lato.variable} ${facultyGlyphic.variable} ${inter.variable}`} suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${lato.className} flex min-h-dvh flex-col bg-background font-sans font-normal text-foreground antialiased`}
      >
        <NextIntlClientProvider messages={messages}>
          <Providers>
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <LocaleFooter locale={locale} />
            <SupportFab />
            <BottomTabBar />
            <AuthModal />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
