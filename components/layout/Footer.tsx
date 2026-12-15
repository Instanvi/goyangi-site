import Link from "next/link";
import {
  EnvelopeSimple,
  FacebookLogo,
  InstagramLogo,
  Phone,
  WhatsappLogo,
  XLogo,
} from "@phosphor-icons/react/dist/ssr";
import type { PopularRoute } from "@/lib/types";

interface FooterProps {
  locale: string;
  description: string;
  popularRoutesLabel: string;
  popularRoutes: PopularRoute[];
  companyLabel: string;
  supportLabel: string;
  contactLabel: string;
  followLabel: string;
  whatsappLabel: string;
  phoneLabel: string;
  emailLabel: string;
  copyright: string;
  paySecurelyLabel: string;
}

const PAYMENT_LOGOS = [
  { src: "/images/payments/mtn.png", alt: "MTN Mobile Money", width: 44, height: 20 },
  { src: "/images/payments/orange.png", alt: "Orange Money", width: 44, height: 20 },
  { src: "/images/payments/visa.png", alt: "Visa", width: 40, height: 20 },
  { src: "/images/payments/card.png", alt: "Debit and credit cards", width: 28, height: 20 },
] as const;

const WHATSAPP_HREF =
  "https://wa.me/237670000111?text=Hello%20Goyanki%2C%20I%20need%20help%20booking%20a%20bus%20ticket.";
const PHONE_HREF = "tel:+237699000222";
const EMAIL_HREF = "mailto:support@goyanki.cm";

const SOCIAL_LINKS = [
  {
    href: "https://www.facebook.com/goyanki",
    label: "Facebook",
    Icon: FacebookLogo,
  },
  {
    href: "https://www.instagram.com/goyanki",
    label: "Instagram",
    Icon: InstagramLogo,
  },
  {
    href: "https://x.com/goyanki",
    label: "X",
    Icon: XLogo,
  },
  {
    href: WHATSAPP_HREF,
    label: "WhatsApp",
    Icon: WhatsappLogo,
  },
] as const;

export function Footer({
  locale,
  description,
  popularRoutesLabel,
  popularRoutes,
  companyLabel,
  supportLabel,
  contactLabel,
  followLabel,
  whatsappLabel,
  phoneLabel,
  emailLabel,
  copyright,
  paySecurelyLabel,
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
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8">
        <div className="lg:col-span-4">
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
            <span className="font-heading text-lg font-medium text-white">
              Goyanki
            </span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-primary-100">
            {description}
          </p>

          <div className="mt-5">
            <h3 className="text-sm font-medium text-white">{followLabel}</h3>
            <ul className="mt-3 flex flex-wrap items-center gap-2">
              {SOCIAL_LINKS.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-white/40 hover:bg-white/10"
                  >
                    <Icon size={18} weight="fill" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-sm font-medium text-white">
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

        <div className="lg:col-span-2">
          <h3 className="text-sm font-medium text-white">{companyLabel}</h3>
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

        <div className="lg:col-span-2">
          <h3 className="text-sm font-medium text-white">{supportLabel}</h3>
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
            <li>
              <Link href={`/${locale}/help`} className="hover:text-white">
                Help & FAQ
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-sm font-medium text-white">{contactLabel}</h3>
          <ul className="mt-3 space-y-3 text-sm text-primary-100">
            <li>
              <a
                href={WHATSAPP_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-start gap-2 transition-colors hover:text-white"
              >
                <WhatsappLogo
                  size={16}
                  weight="fill"
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-[11px] text-primary-200">
                    {whatsappLabel}
                  </span>
                  +237 670 000 111
                </span>
              </a>
            </li>
            <li>
              <a
                href={PHONE_HREF}
                className="inline-flex items-start gap-2 transition-colors hover:text-white"
              >
                <Phone
                  size={16}
                  weight="fill"
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-[11px] text-primary-200">
                    {phoneLabel}
                  </span>
                  +237 699 000 222
                </span>
              </a>
            </li>
            <li>
              <a
                href={EMAIL_HREF}
                className="inline-flex items-start gap-2 transition-colors hover:text-white"
              >
                <EnvelopeSimple
                  size={16}
                  weight="fill"
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-[11px] text-primary-200">
                    {emailLabel}
                  </span>
                  support@goyanki.cm
                </span>
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-7xl border-t border-white/20 px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-center text-xs text-primary-100 sm:text-left">
            {copyright}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-primary-100">
            <span className="font-medium text-white/90">{paySecurelyLabel}</span>
            <div className="flex items-center gap-2.5">
              {PAYMENT_LOGOS.map((logo) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={logo.src}
                  src={logo.src}
                  alt={logo.alt}
                  width={logo.width}
                  height={logo.height}
                  className="h-5 w-auto rounded-sm bg-white/95 object-contain px-1 py-0.5"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
