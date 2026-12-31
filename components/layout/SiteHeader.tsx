"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CaretDown,
  Moon,
  Sun,
  Question,
  MagnifyingGlass,
  SignOut,
  UserCircle,
} from "@phosphor-icons/react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  getAccountBookings,
  getAccountTickets,
  signOutAccount,
} from "@/lib/api/auth";
import { SupportUnreadDot } from "@/features/support/components/unread-dot";
import { useAuthStore } from "@/store/auth";
import { useHeroChrome } from "@/store/hero-chrome";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const t = useTranslations("nav");
  const tAccount = useTranslations("account");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { user, openAuthModal, clearSession } = useAuthStore();
  const overHero = useHeroChrome((s) => s.overHero);
  const queryClient = useQueryClient();

  const prefetchAccount = () => {
    if (!user?.id) return;
    void queryClient.prefetchQuery({
      queryKey: ["account-bookings", user.id],
      queryFn: getAccountBookings,
      staleTime: 60_000,
    });
    void queryClient.prefetchQuery({
      queryKey: ["account-tickets", user.id],
      queryFn: getAccountTickets,
      staleTime: 60_000,
    });
  };

  const initials = (user?.name ?? "")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "U";

  const handleSignOut = async () => {
    try {
      await signOutAccount();
    } catch {
      // Clear local session even if the API call fails.
    }
    clearSession();
    toast.success(tAccount("signedOut"));
    router.push(`/${locale}`);
  };

  const navLinks = [
    { href: `/${locale}`, label: t("search"), icon: MagnifyingGlass, exact: true },
    { href: `/${locale}/routes`, label: t("routes"), exact: false, wide: true },
    { href: `/${locale}/manage`, label: t("manage"), exact: false },
    { href: `/${locale}/verify`, label: t("verify"), exact: false, wide: true },
    { href: `/${locale}/account`, label: t("account"), icon: UserCircle, exact: false },
    { href: `/${locale}/help`, label: t("help"), icon: Question, exact: false, wide: true },
  ];

  return (
    <header
      className={cn(
        "no-print sticky bg-red-600 top-0 z-40 w-full transition-[background-color,border-color,box-shadow,color] duration-200",
        overHero
          ? "border-b border-transparent bg-transparent text-white"
          : "border-b border-border bg-background/90 text-foreground backdrop-blur-md"
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:h-15 lg:px-8">
        {/* Brand Logo */}
        <Link
          href={`/${locale}`}
          className={cn(
            "flex min-h-[40px] items-center gap-2 focus-visible:outline-none",
            overHero ? "text-white" : "text-foreground"
          )}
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
          <span className="font-heading text-lg font-medium tracking-tight">
            Goyanki
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 md:flex">
          {navLinks.map((item) => {
            const isActive = item.exact
              ? pathname === item.href || pathname === `${item.href}/`
              : pathname.startsWith(item.href.split("#")[0]!) &&
                !item.href.includes("#");
            return (
              <Link
                key={`${item.href}-${item.label}`}
                href={item.href}
                onMouseEnter={
                  item.href.includes("/account") ? prefetchAccount : undefined
                }
                onFocus={
                  item.href.includes("/account") ? prefetchAccount : undefined
                }
                className={cn(
                  "relative whitespace-nowrap rounded-md px-2 py-1.5 text-sm font-medium transition-colors xl:px-2.5",
                  item.wide && "hidden lg:block",
                  overHero
                    ? isActive
                      ? "bg-white/15 text-white"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                    : isActive
                      ? "bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-300"
                      : "text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800"
                )}
              >
                {item.label}
                {item.href.endsWith("/help") ? (
                  <SupportUnreadDot className="absolute right-0.5 top-1" />
                ) : null}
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
            className={cn(
              "h-9 w-9 shrink-0 rounded-full border active:scale-100",
              overHero
                ? "border-white/25 bg-white/10 text-white hover:bg-white/15"
                : "border-border bg-card text-foreground hover:bg-muted"
            )}
          >
            <Sun size={17} weight="regular" className="hidden dark:block" aria-hidden="true" />
            <Moon size={17} weight="regular" className="block dark:hidden" aria-hidden="true" />
          </Button>

          <div
            className={cn(
              "hidden h-5 w-px sm:block",
              overHero ? "bg-white/25" : "bg-border"
            )}
            aria-hidden="true"
          />

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={t("account")}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full border pl-1.5 pr-2 text-sm font-medium shadow-2xs transition-colors",
                    overHero
                      ? "border-white/25 bg-white/10 text-white hover:bg-white/15"
                      : "border-border bg-card text-foreground hover:border-primary-300 hover:bg-muted"
                  )}
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-500 text-[11px] font-medium uppercase text-white">
                    {initials}
                  </span>
                  <span className="hidden max-w-[100px] truncate capitalize sm:inline">
                    {user.name.split(" ")[0]}
                  </span>
                  <CaretDown
                    size={12}
                    weight="bold"
                    className={cn(
                      "shrink-0",
                      overHero ? "text-white/70" : "text-muted-foreground"
                    )}
                    aria-hidden="true"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="font-normal">
                  <div className="truncate text-sm font-medium capitalize text-foreground">
                    {user.name}
                  </div>
                  {user.phoneNumber || user.email ? (
                    <div className="truncate text-xs font-normal text-muted-foreground">
                      {user.phoneNumber || user.email}
                    </div>
                  ) : null}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link
                    href={`/${locale}/account`}
                    className="cursor-pointer"
                    onMouseEnter={prefetchAccount}
                    onFocus={prefetchAccount}
                  >
                    <UserCircle size={15} weight="regular" />
                    <span>{t("account")}</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => void handleSignOut()}
                  className="cursor-pointer text-red-600 focus:bg-red-50 focus:text-red-700 dark:text-red-400 dark:focus:bg-red-950/40 dark:focus:text-red-300"
                >
                  <SignOut size={15} weight="regular" />
                  <span>{tAccount("signOut")}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={openAuthModal}
              className="h-9 rounded-full bg-primary-500 px-4 text-xs font-medium text-white shadow-xs hover:bg-primary-600 sm:text-sm"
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
