import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Footer } from "@/components/layout/Footer";
import { getCachedPopularRoutes } from "@/lib/cache/directory";

async function LocaleFooterInner({ locale }: { locale: string }) {
  const [tFooter, popularRoutes] = await Promise.all([
    getTranslations("footer"),
    getCachedPopularRoutes(),
  ]);

  return (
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
  );
}

/** Streams footer (incl. popular routes) so locale layout does not block page chrome. */
export function LocaleFooter({ locale }: { locale: string }) {
  return (
    <Suspense
      fallback={
        <footer
          className="mt-auto min-h-[12rem] border-t border-border bg-muted/20"
          aria-hidden
        />
      }
    >
      <LocaleFooterInner locale={locale} />
    </Suspense>
  );
}
