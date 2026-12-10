import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "../globals.css";
import { Providers } from "@/components/layout/Providers";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { BottomTabBar } from "@/components/layout/BottomTabBar";
import { Footer } from "@/components/layout/Footer";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-heading",
  subsets: ["latin"],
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

  const [messages, tFooter] = await Promise.all([
    getMessages(),
    getTranslations("footer"),
  ]);

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakartaSans.variable}`}
    >
      <body className="flex min-h-dvh flex-col bg-background text-foreground antialiased">
        <NextIntlClientProvider messages={messages}>
          <Providers>
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <Footer
              locale={locale}
              description={tFooter("description")}
              popularRoutesLabel={tFooter("popularRoutes")}
              companyLabel={tFooter("company")}
              supportLabel={tFooter("support")}
              copyright={tFooter("copyright", { year: new Date().getFullYear() })}
            />
            <BottomTabBar />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
