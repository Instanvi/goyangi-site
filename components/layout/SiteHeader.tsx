"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import {
  Bus,
  Globe,
  Moon,
  Sun,
  Ticket,
  Question,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  const switchLocale = () => {
    const nextLocale = locale === "en" ? "fr" : "en";
    const segments = pathname.split("/");
    if (segments[1] === "en" || segments[1] === "fr") {
      segments[1] = nextLocale;
    } else {
      segments.splice(1, 0, nextLocale);
    }
    router.push(segments.join("/") || `/${nextLocale}`);
  };

  const navLinks = [
    { href: `/${locale}`, label: t("search"), icon: MagnifyingGlass, exact: true },
    { href: `/${locale}#popular-routes`, label: t("routes"), exact: false },
    { href: `/${locale}#operators`, label: t("operators"), exact: false },
    { href: `/${locale}/manage`, label: t("manage"), icon: Ticket, exact: false },
    { href: `/${locale}/help`, label: t("help"), icon: Question, exact: false },
  ];

  return (
    <header className="no-print sticky top-0 z-40 w-full border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          href={`/${locale}`}
          className="flex min-h-[44px] items-center gap-2.5 text-foreground focus-visible:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-500 text-white shadow-sm">
            <Bus size={22} weight="fill" aria-hidden="true" />
          </span>
          <span className="font-heading text-xl font-extrabold tracking-tight text-foreground">
            Bayline
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => {
            const isActive = item.exact
              ? pathname === item.href || pathname === `${item.href}/`
              : pathname.startsWith(item.href.split("#")[0]) && !item.href.includes("#");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-300"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-foreground dark:text-neutral-300 dark:hover:bg-neutral-800"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={switchLocale}
            aria-label="Switch language"
            className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <Globe size={18} weight="regular" aria-hidden="true" />
            <span className="uppercase">{locale === "en" ? "FR" : "EN"}</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label={t("darkMode")}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-muted"
          >
            <Sun size={18} weight="regular" className="hidden dark:block" aria-hidden="true" />
            <Moon size={18} weight="regular" className="block dark:hidden" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
