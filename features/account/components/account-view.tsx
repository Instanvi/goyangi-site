"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import {
  Bus,
  CheckCircle,
  CreditCard,
  PencilSimple,
  QrCode,
  Receipt,
  SignOut,
  Ticket,
  UserCircle,
  Check,
  X,
} from "@phosphor-icons/react";
import {
  getAccountBookings,
  getAccountPayments,
  getAccountProfile,
  getAccountTickets,
  signOutAccount,
  updateAccountProfile,
} from "@/lib/api/auth";
import {
  ACCOUNT_TABS,
  type AccountTab,
} from "@/features/account/constants";
import { useAuthStore } from "@/store/auth";
import { AuthForm } from "@/components/auth/AuthForm";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn, formatDate, formatTime, formatXAF } from "@/lib/utils";

const nameSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters").max(80),
});

type NameValues = z.infer<typeof nameSchema>;

const ACCOUNT_TAB_ICONS = {
  bookings: Receipt,
  tickets: Ticket,
  payments: CreditCard,
} as const;

const ACCOUNT_TAB_LABEL_KEYS = {
  bookings: "tabBookings",
  tickets: "tabTickets",
  payments: "tabPayments",
} as const;

export default function AccountPage() {
  const t = useTranslations("account");
  const locale = useLocale();
  const { user, isOfflineDemo, setSession, updateUser, clearSession } =
    useAuthStore();

  const [activeTab, setActiveTab] = useState<AccountTab>("bookings");
  const [editingName, setEditingName] = useState(false);
  const [expandedQrId, setExpandedQrId] = useState<string | null>(null);

  const nameForm = useForm<NameValues>({
    resolver: zodResolver(nameSchema),
    defaultValues: { name: user?.name ?? "" },
  });

  const sessionQuery = useQuery({
    queryKey: ["account-session"],
    queryFn: async () => {
      const res = await getAccountProfile();
      if (res.user) {
        setSession(res.user, res.isOfflineDemo);
      }
      return res;
    },
    staleTime: 60_000,
  });

  const checkingSession = sessionQuery.isPending && !user;

  const { data: bookings = [], isLoading: bookingsLoading } = useQuery({
    queryKey: ["account-bookings", user?.id],
    queryFn: getAccountBookings,
    enabled: Boolean(user),
  });

  const { data: tickets = [], isLoading: ticketsLoading } = useQuery({
    queryKey: ["account-tickets", user?.id],
    queryFn: getAccountTickets,
    enabled: Boolean(user),
  });

  const { data: payments = [], isLoading: paymentsLoading } = useQuery({
    queryKey: ["account-payments", user?.id],
    queryFn: getAccountPayments,
    enabled: Boolean(user),
  });

  const handleSaveName = nameForm.handleSubmit(async (values) => {
    if (!user) return;
    try {
      const res = await updateAccountProfile(values.name);
      updateUser({ name: res.user.name });
      setEditingName(false);
      toast.success(t("profileUpdated"));
    } catch {
      toast.error(t("profileUpdateError"));
    }
  });

  const handleSignOut = async () => {
    await signOutAccount();
    clearSession();
    toast.info(t("signedOut"));
  };

  if (checkingSession && !user) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
        <div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />
        <div className="mt-6 h-64 animate-pulse rounded-2xl border border-border bg-card" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto flex min-h-[calc(100dvh-140px)] w-full max-w-md flex-col justify-center px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
          <AuthForm redirectToAccount={false} />
        </div>
      </main>
    );
  }

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const statusPill = (status: string) => {
    if (status === "confirmed" || status === "paid" || status === "valid") {
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300";
    }
    if (status === "pending") {
      return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300";
    }
    return "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300";
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      {/* Profile Header Card */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-500 font-heading text-lg font-extrabold text-white shadow-xs">
              {initials || <UserCircle size={28} />}
            </div>

            <div className="min-w-0">
              {editingName ? (
                <Form {...nameForm}>
                  <form
                    onSubmit={handleSaveName}
                    className="flex flex-wrap items-center gap-2"
                    noValidate
                  >
                    <FormField
                      control={nameForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem className="space-y-0">
                          <FormControl>
                            <Input
                              type="text"
                              {...field}
                              aria-label={t("nameLabel")}
                              autoFocus
                              className="h-9 w-48 rounded-lg border-primary-500 text-sm font-semibold"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="submit"
                      size="icon"
                      disabled={nameForm.formState.isSubmitting}
                      loading={nameForm.formState.isSubmitting}
                      aria-label={t("saveName")}
                      className="h-9 w-9"
                    >
                      <Check size={16} weight="bold" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => setEditingName(false)}
                      aria-label={t("cancelEdit")}
                      className="h-9 w-9"
                    >
                      <X size={16} weight="bold" />
                    </Button>
                  </form>
                </Form>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="truncate font-heading text-xl font-extrabold text-foreground">
                    {user.name}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      nameForm.reset({ name: user.name });
                      setEditingName(true);
                    }}
                    aria-label={t("editName")}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <PencilSimple size={15} weight="bold" />
                  </button>
                </div>
              )}

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                {user.email && (
                  <span className="inline-flex items-center gap-1">
                    <span>{user.email}</span>
                    {user.emailVerified && (
                      <CheckCircle
                        size={13}
                        weight="fill"
                        className="text-emerald-600"
                        aria-label="Verified email"
                      />
                    )}
                  </span>
                )}
                {user.phoneNumber && (
                  <span className="tabular-nums inline-flex items-center gap-1">
                    <span>{user.phoneNumber}</span>
                    {user.phoneNumberVerified && (
                      <CheckCircle
                        size={13}
                        weight="fill"
                        className="text-emerald-600"
                        aria-label="Verified phone"
                      />
                    )}
                  </span>
                )}
                {isOfflineDemo && (
                  <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    Demo mode
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 self-start rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted sm:self-auto"
          >
            <SignOut size={16} weight="bold" />
            <span>{t("signOut")}</span>
          </button>
        </div>
      </section>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Account sections"
        className="mt-6 grid grid-cols-3 gap-2 rounded-xl border border-border bg-card p-1.5"
      >
        {ACCOUNT_TABS.map((tabId) => {
          const Icon = ACCOUNT_TAB_ICONS[tabId];
          const active = activeTab === tabId;
          const count =
            tabId === "bookings"
              ? bookings.length
              : tabId === "tickets"
                ? tickets.length
                : payments.length;
          return (
            <button
              key={tabId}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tabId)}
              className={cn(
                "flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-xs font-bold transition-colors sm:text-sm",
                active
                  ? "bg-primary-500 text-white shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon size={16} weight={active ? "fill" : "regular"} aria-hidden="true" />
              <span>{t(ACCOUNT_TAB_LABEL_KEYS[tabId])}</span>
              <span
                className={cn(
                  "tabular-nums rounded-full px-1.5 py-0.5 text-[11px]",
                  active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-5">
        {/* Bookings Tab */}
        {activeTab === "bookings" && (
          <div className="space-y-3">
            {bookingsLoading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl border border-border bg-card"
                />
              ))
            ) : bookings.length === 0 ? (
              <EmptyAccountState
                title={t("emptyBookings")}
                ctaLabel={t("searchBuses")}
                href={`/${locale}`}
              />
            ) : (
              bookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="tabular-nums font-heading text-base font-extrabold text-foreground">
                        {b.reference}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize",
                          statusPill(b.status)
                        )}
                      >
                        {b.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {formatDate(b.createdAt, locale)} · {b.channel}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="tabular-nums font-heading text-base font-extrabold text-primary-600 dark:text-primary-400">
                      {formatXAF(b.totalMinor, locale)}
                    </div>
                    <button
                      type="button"
                      className="text-xs font-semibold text-muted-foreground hover:text-primary-600 dark:hover:text-primary-400"
                      onClick={() => setActiveTab("tickets")}
                    >
                      {t("viewTickets")}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tickets Tab */}
        {activeTab === "tickets" && (
          <div className="space-y-3">
            {ticketsLoading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-2xl border border-border bg-card"
                />
              ))
            ) : tickets.length === 0 ? (
              <EmptyAccountState
                title={t("emptyTickets")}
                ctaLabel={t("searchBuses")}
                href={`/${locale}`}
              />
            ) : (
              tickets.map((tk) => {
                const isQrOpen = expandedQrId === tk.id;
                return (
                  <div
                    key={tk.id}
                    className="overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-heading text-base font-extrabold text-foreground">
                            {tk.routeName}
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize",
                              statusPill(tk.status)
                            )}
                          >
                            {tk.status}
                          </span>
                        </div>
                        <div className="tabular-nums mt-1 text-xs text-muted-foreground">
                          {formatDate(tk.departureAt, locale)} ·{" "}
                          {formatTime(tk.departureAt, locale)} · Seat{" "}
                          <span className="font-bold text-foreground">
                            {tk.seatNumber}
                          </span>{" "}
                          · {formatXAF(tk.fareMinor, locale)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedQrId(isQrOpen ? null : tk.id)
                        }
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 text-xs font-semibold text-foreground hover:bg-muted"
                      >
                        <QrCode size={16} weight="bold" className="text-primary-500" />
                        <span>{isQrOpen ? t("hideQr") : t("showQr")}</span>
                      </button>
                    </div>

                    {isQrOpen && (
                      <div className="mt-4 flex flex-col items-center border-t border-dashed border-border pt-4">
                        <div className="rounded-xl border border-border bg-white p-3">
                          <QRCodeSVG value={tk.qrCode} size={136} level="M" />
                        </div>
                        <span className="tabular-nums mt-2 text-xs font-bold text-foreground">
                          {tk.qrCode}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Payments Tab */}
        {activeTab === "payments" && (
          <div className="space-y-3">
            {paymentsLoading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl border border-border bg-card"
                />
              ))
            ) : payments.length === 0 ? (
              <EmptyAccountState
                title={t("emptyPayments")}
                ctaLabel={t("searchBuses")}
                href={`/${locale}`}
              />
            ) : (
              payments.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-heading text-sm font-bold capitalize text-foreground">
                        {p.method.replace("_", " ")}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize",
                          statusPill(p.status)
                        )}
                      >
                        {p.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {formatDate(p.paidAt ?? p.createdAt, locale)}
                    </div>
                  </div>
                  <div className="tabular-nums font-heading text-base font-extrabold text-foreground">
                    {formatXAF(p.amountMinor, locale)}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </main>
  );
}

function EmptyAccountState({
  title,
  ctaLabel,
  href,
}: {
  title: string;
  ctaLabel: string;
  href: string;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-border bg-card p-10 text-center">
      <Bus size={34} className="text-muted-foreground" />
      <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
      <Link
        href={href}
        className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary-500 px-5 text-sm font-semibold text-white hover:bg-primary-600"
      >
        {ctaLabel}
      </Link>
    </div>
  );
}
