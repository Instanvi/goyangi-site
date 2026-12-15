import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { Inter } from "next/font/google";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import "../globals.css";
import { Providers } from "@/components/layout/Providers";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { BottomTabBar } from "@/components/layout/BottomTabBar";
import { Footer } from "@/components/layout/Footer";
import { getCachedPopularRoutes } from "@/lib/cache/directory";
import { AuthModal } from "@/components/auth/AuthModal";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500"],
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

  const [messages, tFooter, popularRoutes] = await Promise.all([
    getMessages(),
    getTranslations("footer"),
    getCachedPopularRoutes(),
  ]);

  return (
    <html lang={locale} className={inter.variable} suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${inter.className} flex min-h-dvh flex-col bg-background font-sans font-normal text-foreground antialiased`}
      >
        <NextIntlClientProvider messages={messages}>
          <Providers>
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <Footer
              locale={locale}
              description={tFooter("description")}
              popularRoutesLabel={tFooter("popularRoutes")}
              popularRoutes={popularRoutes}
              companyLabel={tFooter("company")}
              supportLabel={tFooter("support")}
              contactLabel={tFooter("contact")}
              followLabel={tFooter("follow")}
              whatsappLabel={tFooter("whatsapp")}
              phoneLabel={tFooter("phone")}
              emailLabel={tFooter("email")}
              copyright={tFooter("copyright", { year: new Date().getFullYear() })}
              paySecurelyLabel={tFooter("paySecurely")}
            />
            <BottomTabBar />
            <AuthModal />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
