import Link from "next/link";

interface FooterProps {
  locale: string;
  description: string;
  popularRoutesLabel: string;
  companyLabel: string;
  supportLabel: string;
  copyright: string;
}

export function Footer({
  locale,
  description,
  popularRoutesLabel,
  companyLabel,
  supportLabel,
  copyright,
}: FooterProps) {
  const routes = [
    { label: "Douala → Yaoundé", from: "douala", to: "yaounde" },
    { label: "Yaoundé → Bafoussam", from: "yaounde", to: "bafoussam" },
    { label: "Douala → Bafoussam", from: "douala", to: "bafoussam" },
    { label: "Douala → Kribi", from: "douala", to: "kribi" },
    { label: "Douala → Buea", from: "douala", to: "buea" },
  ];

  return (
    <footer className="no-print border-t border-border bg-neutral-50 pb-24 pt-12 dark:bg-neutral-950 md:pb-12">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Link href={`/${locale}`} className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-primary-500">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/emptyfood.png"
                alt=""
                width={22}
                height={22}
                className="h-[22px] w-[22px] object-contain"
                aria-hidden="true"
              />
            </span>
            <span className="font-heading text-lg font-extrabold text-foreground">
              Goyanki
            </span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {popularRoutesLabel}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {routes.map((r) => (
              <li key={r.label}>
                <Link
                  href={`/${locale}/search?from=${r.from}&to=${r.to}`}
                  className="transition-colors hover:text-primary-600 dark:hover:text-primary-400"
                >
                  {r.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-foreground">{companyLabel}</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href={`/${locale}/routes`} className="hover:text-primary-600">
                Routes
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/operators`} className="hover:text-primary-600">
                Operators
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/manage`} className="hover:text-primary-600">
                Manage booking
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/help`} className="hover:text-primary-600">
                Help & FAQ
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-foreground">{supportLabel}</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href={`/${locale}/privacy`} className="hover:text-primary-600">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/terms`} className="hover:text-primary-600">
                Terms & Conditions
              </Link>
            </li>
            <li className="mt-4 pt-2 border-t border-border">
              WhatsApp: +237 670 000 111
            </li>
            <li>support@goyanki.cm</li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-7xl border-t border-border px-4 pt-6 text-center text-xs text-muted-foreground sm:px-6 lg:px-8">
        {copyright}
      </div>
    </footer>
  );
}
