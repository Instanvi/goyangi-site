import Link from "next/link";
import type { PopularRoute } from "@/lib/types";

interface FooterProps {
  locale: string;
  description: string;
  popularRoutesLabel: string;
  popularRoutes: PopularRoute[];
  companyLabel: string;
  supportLabel: string;
  copyright: string;
}

export function Footer({
  locale,
  description,
  popularRoutesLabel,
  popularRoutes,
  companyLabel,
  supportLabel,
  copyright,
}: FooterProps) {
  const routes = [...popularRoutes]
    .sort(
      (a, b) =>
        b.dailyDepartures - a.dailyDepartures ||
        a.fromPriceMinor - b.fromPriceMinor
    )
    .slice(0, 5);

  return (
    <footer className="no-print border-t border-primary-800 bg-primary-700 pb-24 pt-12 text-primary-100 dark:border-primary-950 dark:bg-primary-900 md:pb-12">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Link href={`/${locale}`} className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/emptyfood.png"
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 object-contain mix-blend-lighten"
              aria-hidden="true"
            />
            <span className="font-heading text-lg font-extrabold text-white">
              Goyanki
            </span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-primary-100">
            {description}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">
            {popularRoutesLabel}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-primary-100">
            {routes.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/${locale}/search?from=${encodeURIComponent(r.fromCityId)}&to=${encodeURIComponent(r.toCityId)}`}
                  className="transition-colors hover:text-white"
                >
                  {r.fromCityName} → {r.toCityName}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">{companyLabel}</h3>
          <ul className="mt-3 space-y-2 text-sm text-primary-100">
            <li>
              <Link href={`/${locale}/routes`} className="hover:text-white">
                Routes
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/operators`} className="hover:text-white">
                Operators
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/manage`} className="hover:text-white">
                Manage booking
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/help`} className="hover:text-white">
                Help & FAQ
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">{supportLabel}</h3>
          <ul className="mt-3 space-y-2 text-sm text-primary-100">
            <li>
              <Link href={`/${locale}/privacy`} className="hover:text-white">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/terms`} className="hover:text-white">
                Terms & Conditions
              </Link>
            </li>
            <li className="mt-4 border-t border-white/20 pt-2">
              WhatsApp: +237 670 000 111
            </li>
            <li>support@goyanki.cm</li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-7xl border-t border-white/20 px-4 pt-6 text-center text-xs text-primary-100 sm:px-6 lg:px-8">
        {copyright}
      </div>
    </footer>
  );
}
