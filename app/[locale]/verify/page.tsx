import type { Metadata } from "next";
import { Suspense } from "react";
import ManageBookingPage from "@/features/manage/components/manage-view";
import { Skeleton } from "@/components/ui/skeleton";
import {
  breadcrumbJsonLd,
  buildPageMetadata,
  jsonLdScript,
  seoKeywords,
  siteUrl,
} from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isFr = locale.startsWith("fr");
  return buildPageMetadata({
    locale,
    path: "/verify",
    title: isFr ? "Vérifier un billet" : "Verify ticket",
    description: isFr
      ? "Vérifiez un code BK- ou le slug du billet Goyanki sans téléphone."
      : "Check a Goyanki BK- code or ticket slug without a phone number.",
    keywords: seoKeywords(locale),
  });
}

function VerifyPageSkeleton() {
  return (
    <main
      className="mx-auto w-full max-w-3xl px-4 pb-24 pt-8 sm:px-6 lg:px-8"
      role="status"
      aria-busy="true"
      aria-label="Loading verify form"
    >
      <div className="mb-6">
        <Skeleton className="h-7 w-48" />
      </div>
      <div className="space-y-5">
        <Skeleton className="h-11 w-full max-w-md rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-40" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-12 w-14 rounded-xl" />
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-10 rounded-xl sm:w-11" />
            ))}
          </div>
        </div>
        <Skeleton className="h-11 w-full rounded-lg sm:w-40" />
      </div>
      <div className="mt-10 space-y-2.5 border-t border-border pt-8">
        <Skeleton className="h-4 w-full max-w-xl" />
        <Skeleton className="h-4 w-full max-w-lg" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      <span className="sr-only">Loading…</span>
    </main>
  );
}

export default async function VerifyTicketsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isFr = locale.startsWith("fr");
  const base = siteUrl();
  const breadcrumbLd = breadcrumbJsonLd([
    { name: isFr ? "Accueil" : "Home", url: `${base}/${locale}` },
    {
      name: isFr ? "Vérifier un billet" : "Verify ticket",
      url: `${base}/${locale}/verify`,
    },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbLd) }}
      />
      <Suspense fallback={<VerifyPageSkeleton />}>
        <ManageBookingPage forcedMode="verify" />
      </Suspense>
    </>
  );
}
