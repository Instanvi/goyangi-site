"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import {
  Moon,
  Sun,
  Ticket,
  Question,
  MagnifyingGlass,
  UserCircle,
} from "@phosphor-icons/react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/auth";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { user, openAuthModal } = useAuthStore();

  const navLinks = [
    { href: `/${locale}`, label: t("search"), icon: MagnifyingGlass, exact: true },
    { href: `/${locale}/routes`, label: t("routes"), exact: false },
    { href: `/${locale}/operators`, label: t("operators"), exact: false },
    { href: `/${locale}/manage`, label: t("manage"), icon: Ticket, exact: false },
    { href: `/${locale}/help`, label: t("help"), icon: Question, exact: false },
  ];

  return (
    <header className="no-print sticky top-0 z-40 w-full border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:h-15 lg:px-8">
        {/* Brand Logo */}
        <Link
          href={`/${locale}`}
          className="flex min-h-[40px] items-center gap-2 text-foreground focus-visible:outline-none"
        >
          <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-primary-500 shadow-xs">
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
          <span className="font-heading text-lg font-extrabold tracking-tight text-foreground">
            Goyanki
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
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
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
          <LanguageSwitcher />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label={t("darkMode")}
            className="h-9 w-9 shrink-0 rounded-full border border-border bg-card text-foreground hover:bg-muted active:scale-100"
          >
            <Sun size={17} weight="regular" className="hidden dark:block" aria-hidden="true" />
            <Moon size={17} weight="regular" className="block dark:hidden" aria-hidden="true" />
          </Button>

          <div className="hidden h-5 w-px bg-border sm:block" aria-hidden="true" />

          {user ? (
            <Link
              href={`/${locale}/account`}
              aria-label={t("account")}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card pl-1.5 pr-3 text-sm font-semibold text-foreground shadow-2xs transition-colors hover:border-primary-300 hover:bg-muted"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-500 text-[11px] font-bold text-white">
                {user.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
              <span className="hidden max-w-[100px] truncate sm:inline">
                {user.name.split(" ")[0]}
              </span>
            </Link>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={openAuthModal}
              className="h-9 rounded-full bg-primary-500 px-4 text-xs font-semibold text-white shadow-xs hover:bg-primary-600 sm:text-sm"
            >
              <UserCircle size={17} weight="fill" aria-hidden="true" />
              <span>{t("signIn")}</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
