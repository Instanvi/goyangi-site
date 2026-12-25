"use client";

import { rideName } from "@/features/bookings/lib/ride";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import {
  CheckCircle,
  MagnifyingGlass,
  Ticket,
  WarningCircle,
  XCircle,
  QrCode,
} from "@phosphor-icons/react";
import {
  cancelOnlineBooking,
  confirmOnlineReservation,
  lookupOnlineBooking,
  verifyOnlineBookingCode,
} from "@/features/bookings/api/bookings.service";
import {
  cancelItinerary,
  confirmItinerary,
  lookupItinerary,
} from "@/features/itineraries/api/itineraries.service";
import { PAYMENT_POLL_MS } from "@/features/bookings/constants";
import { CancelBookingDialog } from "@/features/manage/components/cancel-booking-dialog";
import { ConfirmReservationForm } from "@/features/manage/components/confirm-reservation-form";
import type { ItineraryDetail } from "@/features/itineraries/types";
import { useBookingStore } from "@/store/booking";
import { useAuthStore } from "@/store/auth";
import { Button } from "@/components/ui/button";
import { ReturnTripPrompt } from "@/features/bookings/components/return-trip-prompt";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  BK_CODE_RE,
  TKT_CODE_RE,
  VerifyCodeOtpInput,
  isCompleteVerifyCode,
} from "@/components/manage/VerifyCodeOtpInput";
import type {
  OnlineBookingDetail,
  OnlineBookingVerifyResult,
} from "@/lib/types";
import {
  cn,
  formatDate,
  formatTime,
  formatXAF,
  isValidEmail,
  isValidPhone,
  normalizeContact,
  normalizePhone,
} from "@/lib/utils";

function hasUsableTicket(booking: OnlineBookingDetail) {
  return !["cancelled", "expired", "refunded"].includes(booking.status);
}

const lookupSchema = z.object({
  reference: z.string().trim().min(4, "Enter a booking or itinerary reference"),
  contact: z
    .string()
    .trim()
    .min(5, "Enter a phone number or email")
    .refine(
      (v) => isValidPhone(v) || isValidEmail(v),
      "Enter a valid phone number or email"
    ),
});

const verifySchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .refine(
      (v) => BK_CODE_RE.test(v) || TKT_CODE_RE.test(v),
      "Enter the full BK- code or ticket slug"
    ),
});

type LookupValues = z.infer<typeof lookupSchema>;
type VerifyValues = z.infer<typeof verifySchema>;
type ManageMode = "lookup" | "verify";
type VerifyKind = "reservation" | "booking";

async function lookupByRef(reference: string, contact: string) {
  if (reference.startsWith("IT-")) {
    const found = await lookupItinerary(reference, contact);
    return { kind: "itinerary" as const, found };
  }
  const found = await lookupOnlineBooking(reference, contact);
  return { kind: "booking" as const, found };
}

export default function ManageBookingPage({
  forcedMode,
  embedded = false,
}: {
  /** When set (e.g. /verify page), lock UI to that mode. */
  forcedMode?: ManageMode;
  /** Home (or other) embed: no page shell/title; parent owns width. */
  embedded?: boolean;
} = {}) {
  const t = useTranslations("manage");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const authUser = useAuthStore((s) => s.user);
  const {
    savedBookings,
    setLatestBookingResponse,
    upsertSavedBooking,
  } = useBookingStore();

  const urlRef = (searchParams.get("ref") ?? "").trim().toUpperCase();
  const urlCode = (searchParams.get("code") ?? "").trim().toUpperCase();
  const urlContact = (
    searchParams.get("contact") ??
    authUser?.phoneNumber ??
    authUser?.email ??
    ""
  ).trim();
  const urlAction = (searchParams.get("action") ?? "").trim().toLowerCase();
  const initialMode: ManageMode =
    forcedMode ??
    (urlCode || (!urlRef && !urlContact && urlAction === "verify")
      ? "verify"
      : "lookup");

  const [mode, setMode] = useState<ManageMode>(initialMode);
  const [verifyKind, setVerifyKind] = useState<VerifyKind>(() => {
    const seed = (urlCode || urlRef).toUpperCase();
    return seed.startsWith("BK-") ? "reservation" : seed ? "booking" : "reservation";
  });
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmProvider, setConfirmProvider] = useState<
    "mtn_momo" | "orange_money"
  >("mtn_momo");
  const [confirmPhone, setConfirmPhone] = useState(
    authUser?.phoneNumber ?? ""
  );
  const [booking, setBooking] = useState<OnlineBookingDetail | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryDetail | null>(null);
  const [verifyResult, setVerifyResult] =
    useState<OnlineBookingVerifyResult | null>(null);
  const [notFound, setNotFound] = useState<string | null>(null);

  const form = useForm<LookupValues>({
    resolver: zodResolver(lookupSchema),
    defaultValues: {
      reference: urlRef,
      contact: urlContact,
    },
  });

  const verifyForm = useForm<VerifyValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: { code: urlCode || urlRef },
  });

  const autoLookupEnabled =
    mode === "lookup" &&
    urlRef.length >= 4 &&
    urlContact.length >= 5 &&
    (isValidPhone(urlContact) || isValidEmail(urlContact));

  const autoLookup = useQuery({
    queryKey: ["manage-lookup", urlRef, urlContact],
    queryFn: () => lookupByRef(urlRef, normalizeContact(urlContact)),
    enabled: autoLookupEnabled,
    // Follow a payment until it settles.
    refetchInterval: (query) =>
      query.state.data?.found?.status === "pending" ? PAYMENT_POLL_MS : false,
    retry: false,
    staleTime: 30_000,
  });

  const autoVerifyCode = (urlCode || urlRef).trim().toUpperCase();
  const autoVerifyKind = autoVerifyCode.startsWith("BK-")
    ? "reservation"
    : autoVerifyCode
      ? "booking"
      : "reservation";
  const autoVerifyEnabled =
    mode === "verify" &&
    isCompleteVerifyCode(autoVerifyKind, autoVerifyCode);

  const autoVerify = useQuery({
    queryKey: ["manage-verify", autoVerifyCode],
    queryFn: () => verifyOnlineBookingCode(autoVerifyCode),
    enabled: autoVerifyEnabled,
    retry: false,
    staleTime: 15_000,
  });

  const watchedVerifyCode = useWatch({ control: verifyForm.control, name: "code" });
  const verifyCodeReady = isCompleteVerifyCode(verifyKind, watchedVerifyCode ?? "");

  const resolvedBooking =
    booking ??
    (autoLookup.data?.kind === "booking" ? autoLookup.data.found : null);
  const resolvedItinerary =
    itinerary ??
    (autoLookup.data?.kind === "itinerary" ? autoLookup.data.found : null);
  const resolvedVerify = verifyResult ?? autoVerify.data ?? null;

  const loading =
    form.formState.isSubmitting ||
    verifyForm.formState.isSubmitting ||
    autoLookup.isFetching ||
    autoVerify.isFetching;

  const onLookup = form.handleSubmit(async (values) => {
    setNotFound(null);
    setBooking(null);
    setItinerary(null);
    setVerifyResult(null);
    try {
      const result = await lookupByRef(
        values.reference.trim().toUpperCase(),
        normalizeContact(values.contact)
      );
      if (!result.found) {
        setNotFound(t("notFound"));
        return;
      }
      if (result.kind === "itinerary") {
        setItinerary(result.found);
      } else {
        setBooking(result.found);
      }
    } catch (err) {
      setNotFound(err instanceof Error ? err.message : t("notFound"));
    }
  });

  const onVerify = verifyForm.handleSubmit(async (values) => {
    setNotFound(null);
    setVerifyResult(null);
    setBooking(null);
    setItinerary(null);
    try {
      const result = await verifyOnlineBookingCode(values.code);
      setVerifyResult(result);
      if (!result.found) {
        setNotFound(t("verifyNotFound"));
      }
    } catch (err) {
      setNotFound(err instanceof Error ? err.message : t("verifyNotFound"));
    }
  });

  const handleConfirmReservation = async () => {
    if (!resolvedBooking?.reservationActive) return;
    const contact =
      form.getValues("contact").trim() ||
      resolvedBooking.customer?.phone ||
      resolvedBooking.customer?.email ||
      "";
    const phone = normalizePhone(confirmPhone.trim());
    if (!isValidPhone(phone)) {
      toast.error(t("confirmPhoneInvalid"));
      return;
    }
    setConfirming(true);
    try {
      const response = await confirmOnlineReservation(resolvedBooking.reference, {
        contact,
        payment: {
          method: "mobile_money",
          provider: confirmProvider,
          phoneNumber: phone,
          returnUrl:
            typeof window !== "undefined"
              ? `${window.location.origin}/${locale}/booking/${resolvedBooking.tickets[0]?.tripId ?? "trip"}/ticket`
              : undefined,
        },
      });
      setLatestBookingResponse(response);
      setBooking(response.booking);
      upsertSavedBooking(response.booking);
      toast.success(t("confirmStarted"));
      const tripId = response.booking.tickets[0]?.tripId;
      if (tripId) {
        router.push(`/${locale}/booking/${tripId}/ticket`);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : t("confirmFailed")
      );
    } finally {
      setConfirming(false);
    }
  };

  const manageContact = normalizeContact(
    form.getValues("contact") ||
      resolvedBooking?.customer?.phone ||
      resolvedBooking?.customer?.email ||
      ""
  );

  const handleCancel = async () => {
    if (!resolvedBooking && !resolvedItinerary) return;
    setCancelling(true);
    try {
      if (resolvedItinerary) {
        const updated = await cancelItinerary(resolvedItinerary.reference, {
          contact: manageContact,
          reason: cancelReason.trim() || "Customer requested cancellation",
        });
        setItinerary(updated);
        toast.info(t("cancelConfirm"));
        return;
      }
      if (!resolvedBooking) return;
      const updated =
        (await cancelOnlineBooking(resolvedBooking.reference, {
          contact: manageContact,
          reason: cancelReason.trim() || "Customer requested cancellation",
        })) ?? {
          ...resolvedBooking,
          status: "cancelled" as const,
          cancelledAt: new Date().toISOString(),
          cancelReason: cancelReason.trim() || "Customer requested cancellation",
          tickets: resolvedBooking.tickets.map((tk) => ({
            ...tk,
            status: "cancelled" as const,
          })),
        };
      setBooking(updated);
      upsertSavedBooking(updated);
      toast.info(t("cancelConfirm"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("cancelFailed"));
    } finally {
      setCancelOpen(false);
      setCancelling(false);
    }
  };

  const handlePayItinerary = async () => {
    if (!resolvedItinerary) return;
    const phone = normalizePhone(confirmPhone.trim());
    if (!isValidPhone(phone)) {
      toast.error(t("confirmPhoneInvalid"));
      return;
    }
    setConfirming(true);
    try {
      await confirmItinerary(resolvedItinerary.reference, {
        contact: manageContact,
        payment: {
          method: "mobile_money",
          provider: confirmProvider,
          phoneNumber: phone,
        },
      });
      toast.success(t("confirmStarted"));
      // Hand over to the URL lookup, which follows the payment until it settles.
      setItinerary(null);
      const params = new URLSearchParams({
        ref: resolvedItinerary.reference,
        contact: manageContact,
      });
      router.replace(`/${locale}/manage?${params.toString()}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("confirmFailed"));
    } finally {
      setConfirming(false);
    }
  };

  const handleViewTicket = (b: OnlineBookingDetail) => {
    const tripId = b.tickets[0]?.tripId ?? "trip";
    const latestPay = b.payments?.[0] ?? null;
    setLatestBookingResponse({
      booking: b,
      payment: latestPay
        ? {
            id: latestPay.id,
            status: latestPay.status,
            method: latestPay.method,
            amountMinor: latestPay.amountMinor,
            currency: latestPay.currency,
            provider: latestPay.provider,
            providerReference: latestPay.providerReference,
            failureReason: latestPay.failureReason ?? null,
            purpose: latestPay.purpose ?? null,
          }
        : null,
      checkoutUrl: null,
      instructions: null,
    });
    router.push(`/${locale}/booking/${tripId}/ticket`);
  };

  const bookingKindOf = (b: OnlineBookingDetail) =>
    b.kind ?? ((b.reservationFeeMinor ?? 0) > 0 ? "reservation" : "booking");

  const bookingStatusLabel = (b: OnlineBookingDetail) => {
    if (b.status === "confirmed") return t("statusConfirmed");
    if (b.status === "cancelled") return t("statusCancelled");
    if (b.status === "expired") return t("statusExpired");
    if (b.status === "pending") {
      if (bookingKindOf(b) === "booking") return t("statusAwaitingPayment");
      return b.reservationActive ? t("statusReserved") : t("statusFeeUnpaid");
    }
    return b.status;
  };

  const statusBadge = (status: OnlineBookingDetail["status"]) => {
    if (status === "confirmed") {
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300";
    }
    if (status === "pending") {
      return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300";
    }
    return "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300";
  };

  const Shell = embedded ? "div" : "main";

  return (
    <Shell
      className={
        embedded
          ? "w-full"
          : "mx-auto w-full max-w-3xl px-4 pb-24 pt-8 sm:px-6 lg:px-8"
      }
    >
      {!embedded && forcedMode !== "verify" ? (
        <ReturnTripPrompt className="mb-6" />
      ) : null}
      {!embedded ? (
        <div className="mb-6">
          <h1 className="font-heading text-xl font-medium text-foreground">
            {forcedMode === "verify" ? t("verifyPageTitle") : t("title")}
          </h1>
          {forcedMode === "verify" ? null : (
            <p className="mt-1.5 text-sm text-muted-foreground">
              {t("subtitle")}
            </p>
          )}
        </div>
      ) : null}

      {!forcedMode ? (
        <div
          role="tablist"
          aria-label={t("modeLabel")}
          className="mb-6 inline-flex w-full max-w-md rounded-full border border-border bg-muted p-1 sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "lookup"}
            onClick={() => {
              setMode("lookup");
              setNotFound(null);
              setVerifyResult(null);
            }}
            className={cn(
              "min-h-10 flex-1 rounded-full px-4 text-sm font-medium transition-colors sm:flex-none sm:px-5",
              mode === "lookup"
                ? "bg-foreground text-background shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t("modeLookup")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "verify"}
            onClick={() => {
              setMode("verify");
              setNotFound(null);
              setBooking(null);
              setItinerary(null);
            }}
            className={cn(
              "min-h-10 flex-1 rounded-full px-4 text-sm font-medium transition-colors sm:flex-none sm:px-5",
              mode === "verify"
                ? "bg-foreground text-background shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t("modeVerify")}
          </button>
        </div>
      ) : null}

      {mode === "lookup" ? (
        <Form {...form}>
          <form onSubmit={onLookup} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="reference"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-medium">
                      {t("codeLabel")}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder={t("codePlaceholder")}
                        className="min-h-[48px] uppercase"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="contact"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-medium">
                      {t("phoneLabel")}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="+237677123456 or marie@example.com"
                        className="min-h-[48px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={loading}
                loading={loading}
                className="min-h-[48px] w-full sm:w-auto"
              >
                <MagnifyingGlass size={18} weight="bold" />
                <span>{t("lookupCta")}</span>
              </Button>
            </div>
          </form>
        </Form>
      ) : (
        <div className="space-y-5">
          <div
            role="tablist"
            aria-label={t("verifyKindLabel")}
            className="inline-flex w-full max-w-md rounded-full border border-border bg-muted p-1 sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={verifyKind === "reservation"}
              onClick={() => {
                setVerifyKind("reservation");
                verifyForm.reset({ code: "" });
                setNotFound(null);
                setVerifyResult(null);
              }}
              className={cn(
                "min-h-10 flex-1 rounded-full px-4 text-sm font-medium transition-colors sm:flex-none sm:px-5",
                verifyKind === "reservation"
                  ? "bg-foreground text-background shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t("verifyKindReservation")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={verifyKind === "booking"}
              onClick={() => {
                setVerifyKind("booking");
                verifyForm.reset({ code: "" });
                setNotFound(null);
                setVerifyResult(null);
              }}
              className={cn(
                "min-h-10 flex-1 rounded-full px-4 text-sm font-medium transition-colors sm:flex-none sm:px-5",
                verifyKind === "booking"
                  ? "bg-foreground text-background shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t("verifyKindBooking")}
            </button>
          </div>

          <Form {...verifyForm}>
            <form onSubmit={onVerify} className="space-y-4" noValidate>
              <FormField
                control={verifyForm.control}
                name="code"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel className="font-medium">
                      {verifyKind === "reservation"
                        ? t("verifyReservationLabel")
                        : t("verifyBookingLabel")}
                    </FormLabel>
                    <FormControl>
                      {verifyKind === "reservation" ? (
                        <VerifyCodeOtpInput
                          kind={verifyKind}
                          value={field.value}
                          disabled={loading}
                          error={Boolean(fieldState.error)}
                          onChange={field.onChange}
                          onComplete={() => {
                            void onVerify();
                          }}
                        />
                      ) : (
                        <Input
                          {...field}
                          value={field.value}
                          disabled={loading}
                          autoCapitalize="characters"
                          autoCorrect="off"
                          spellCheck={false}
                          placeholder={t("verifyBookingPlaceholder")}
                          className="h-12 max-w-md font-mono uppercase"
                          onChange={(e) =>
                            field.onChange(e.target.value.toUpperCase())
                          }
                        />
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={loading || !verifyCodeReady}
                  loading={loading}
                  className="min-h-[48px] w-full sm:w-auto"
                >
                  <MagnifyingGlass size={18} weight="bold" />
                  <span>{t("verifyCta")}</span>
                </Button>
              </div>
            </form>
          </Form>
        </div>
      )}

      {notFound && (
        <div className="mt-6 text-sm font-medium text-red-700 dark:text-red-300">
          {notFound}
        </div>
      )}

      {resolvedVerify?.found ? (
        <div className="mt-6 flex items-start gap-3 border-t border-border pt-6">
          {resolvedVerify.valid ? (
            <CheckCircle
              size={28}
              weight="fill"
              className="shrink-0 text-emerald-600"
            />
          ) : (
            <WarningCircle
              size={28}
              weight="fill"
              className="shrink-0 text-amber-600"
            />
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-base font-medium text-foreground">
                {resolvedVerify.valid
                  ? resolvedVerify.kind === "reservation"
                    ? t("verifyReservationOk")
                    : t("verifyConfirmedOk")
                  : t("verifyInvalid")}
              </p>
              {resolvedVerify.bookingKind ? (
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                    resolvedVerify.bookingKind === "reservation"
                      ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200"
                      : "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200"
                  )}
                >
                  {resolvedVerify.bookingKind === "reservation"
                    ? t("verifyKindLabelReservation")
                    : t("verifyKindLabelBooking")}
                </span>
              ) : null}
            </div>
            {resolvedVerify.reason ? (
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                {t(`verifyReason_${resolvedVerify.reason}`)}
              </p>
            ) : null}
            {resolvedVerify.reference ? (
              <p className="mt-2 tabular-nums text-sm font-medium text-foreground">
                {resolvedVerify.reference}
              </p>
            ) : null}
            {resolvedVerify.tripSummary ? (
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                {resolvedVerify.tripSummary.origin}
                {resolvedVerify.tripSummary.destination
                  ? ` → ${resolvedVerify.tripSummary.destination}`
                  : ""}
                {" · "}
                {formatDate(resolvedVerify.tripSummary.departureAt, locale)}{" "}
                {formatTime(resolvedVerify.tripSummary.departureAt, locale)}
              </p>
            ) : null}
            {resolvedVerify.seats.length > 0 ? (
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                {t("verifySeats", {
                  seats: resolvedVerify.seats.join(", "),
                })}
              </p>
            ) : null}
            {resolvedVerify.expiresAt &&
            resolvedVerify.kind === "reservation" ? (
              <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
                {t("verifyExpires", {
                  time: `${formatDate(resolvedVerify.expiresAt, locale)} ${formatTime(resolvedVerify.expiresAt, locale)}`,
                })}
              </p>
            ) : null}
            {resolvedVerify.paymentWindowExpiresAt &&
            resolvedVerify.reason === "awaiting_payment" ? (
              <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
                {t("verifyPaymentWindow", {
                  time: `${formatDate(resolvedVerify.paymentWindowExpiresAt, locale)} ${formatTime(resolvedVerify.paymentWindowExpiresAt, locale)}`,
                })}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {mode === "verify" ? (
        <ul className="mt-10 list-disc space-y-2.5 border-t border-border pt-8 pl-5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          <li>{t("verifyTip1")}</li>
          <li>{t("verifyTip2")}</li>
          <li>{t("verifyTip3")}</li>
        </ul>
      ) : null}

      {resolvedItinerary && (
        <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <Ticket size={22} weight="duotone" className="text-primary-500" />
              <span className="tabular-nums font-heading text-lg font-medium text-foreground">
                {resolvedItinerary.reference}
              </span>
            </div>
            <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium capitalize text-primary-700">
              {resolvedItinerary.status}
            </span>
          </div>
          {resolvedItinerary.transfer ? (
            <p className="mt-3 text-sm text-muted-foreground">
              {t("transferAt", {
                minutes: resolvedItinerary.transfer.layoverMinutes,
                city:
                  resolvedItinerary.transfer.hub.city ||
                  resolvedItinerary.transfer.hub.name,
              })}
            </p>
          ) : null}
          <div className="mt-4 space-y-3">
            {resolvedItinerary.legs.map((leg) => (
              <div
                key={leg.bookingId}
                className="rounded-xl border border-border/70 bg-muted/30 p-3 text-sm"
              >
                <div className="font-medium text-foreground">
                  {t("busNumber", { number: leg.legSequence })}: {leg.origin} →{" "}
                  {leg.destination}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {leg.operatorName} · {leg.bookingReference} ·{" "}
                  {formatTime(leg.departureAt, locale)}
                </div>
                {leg.tickets[0]?.boarding ? (
                  <div className="mt-1 text-xs font-medium text-foreground">
                    {t("boardAt", { station: leg.tickets[0].boarding.name })}
                  </div>
                ) : null}
                {leg.qrEnabled &&
                  leg.tickets.map((tk) =>
                    tk.qrCode ? (
                      <div
                        key={tk.id}
                        className="mr-2 mt-3 inline-flex flex-col items-center gap-1.5 rounded-lg border border-border bg-white p-3 text-xs font-medium text-neutral-800"
                      >
                        <QRCodeSVG value={tk.qrCode} size={128} level="M" />
                        <span>
                          {tk.passengerName} · {tk.seatNumber}
                        </span>
                        <span className="tabular-nums text-[11px]">
                          {tk.qrCode}
                        </span>
                      </div>
                    ) : null
                  )}
              </div>
            ))}
          </div>
          {resolvedItinerary.status === "pending" &&
          resolvedItinerary.mode === "reserve" ? (
            <ConfirmReservationForm
              provider={confirmProvider}
              onProviderChange={setConfirmProvider}
              phone={confirmPhone}
              onPhoneChange={setConfirmPhone}
              confirming={confirming}
              onConfirm={() => void handlePayItinerary()}
            />
          ) : null}
          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <span className="tabular-nums font-medium text-primary-600">
              {formatXAF(resolvedItinerary.totalMinor, locale)}
            </span>
            {(resolvedItinerary.status === "confirmed" ||
              resolvedItinerary.status === "pending") && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={cancelling}
                loading={cancelling}
                onClick={() => setCancelOpen(true)}
              >
                <XCircle size={14} />
                {t("cancel")}
              </Button>
            )}
          </div>
        </div>
      )}

      {resolvedBooking && (
        <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <Ticket size={22} weight="duotone" className="text-primary-500" />
              <span className="tabular-nums font-heading text-lg font-medium text-foreground">
                {resolvedBooking.reference}
              </span>
              <span
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                  bookingKindOf(resolvedBooking) === "reservation"
                    ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200"
                    : "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200"
                )}
              >
                {bookingKindOf(resolvedBooking) === "reservation"
                  ? t("kindReservation")
                  : t("kindBooking")}
              </span>
            </div>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium",
                statusBadge(resolvedBooking.status)
              )}
            >
              {bookingStatusLabel(resolvedBooking)}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <div className="text-xs text-muted-foreground">Route</div>
              <div className="font-medium text-foreground">
                {rideName(resolvedBooking.tickets[0]) ?? "Intercity Bus"}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Departure</div>
              <div className="tabular-nums font-medium text-foreground">
                {(resolvedBooking.tickets[0]?.boarding?.at ??
                  resolvedBooking.tickets[0]?.departureAt)
                  ? `${formatDate(resolvedBooking.tickets[0].boarding?.at ??
                        resolvedBooking.tickets[0].departureAt, locale)} · ${formatTime(resolvedBooking.tickets[0].boarding?.at ??
                        resolvedBooking.tickets[0].departureAt, locale)}`
                  : formatDate(resolvedBooking.createdAt, locale)}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Passenger & Seats</div>
              <div className="font-medium text-foreground">
                {resolvedBooking.customer
                  ? `${resolvedBooking.customer.firstName} ${resolvedBooking.customer.lastName}`
                  : resolvedBooking.tickets[0]?.passengerName}{" "}
                · Seats{" "}
                {resolvedBooking.tickets.map((tk) => tk.seatNumber).join(", ")}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Total</div>
              <div className="tabular-nums font-medium text-primary-600 dark:text-primary-400">
                {formatXAF(resolvedBooking.totalMinor, locale)}
              </div>
            </div>
          </div>

          {resolvedBooking.reservationActive ? (
            <div className="mt-4 space-y-3 border-t border-border pt-4">
              <p className="text-sm font-medium text-black">
                {t("confirmTitle")}
              </p>
              <p className="text-sm text-neutral-600">{t("confirmSubtitle")}</p>
              <div className="space-y-1.5">
                <Label className="font-medium">{t("confirmMethodLabel")}</Label>
                <div className="flex flex-wrap gap-2">
                  {(["mtn_momo", "orange_money"] as const).map((provider) => (
                    <button
                      key={provider}
                      type="button"
                      onClick={() => setConfirmProvider(provider)}
                      className={cn(
                        "min-h-[40px] rounded-md border px-3 text-xs font-medium transition-colors",
                        confirmProvider === provider
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-background text-foreground hover:border-foreground/40"
                      )}
                    >
                      {provider === "mtn_momo" ? "MTN MoMo" : "Orange Money"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPhone" className="font-medium">
                  {t("confirmPhoneLabel")}
                </Label>
                <Input
                  id="confirmPhone"
                  type="tel"
                  value={confirmPhone}
                  onChange={(e) => setConfirmPhone(e.target.value)}
                  placeholder="+2376XXXXXXXX"
                  className="min-h-[42px] text-sm"
                />
              </div>
              <Button
                type="button"
                disabled={confirming}
                loading={confirming}
                onClick={() => void handleConfirmReservation()}
                className="min-h-[44px] w-full sm:w-auto"
              >
                {t("confirmCta")}
              </Button>
            </div>
          ) : null}

          {(resolvedBooking.status === "confirmed" ||
            resolvedBooking.status === "pending") && (
            <div className="mt-4 space-y-1.5 border-t border-border pt-4">
              <Label
                htmlFor="cancelReason"
                className="text-xs text-muted-foreground"
              >
                Cancellation reason (optional)
              </Label>
              <Input
                id="cancelReason"
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Change of travel plans"
                className="min-h-[42px] text-sm"
              />
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2.5 border-t border-border pt-4 empty:hidden">
            {hasUsableTicket(resolvedBooking) && (
              <Button
                type="button"
                onClick={() => handleViewTicket(resolvedBooking)}
                className="min-h-[44px]"
              >
                <QrCode size={16} weight="bold" />
                {t("viewTicket")}
              </Button>
            )}

            {(resolvedBooking.status === "confirmed" ||
              resolvedBooking.status === "pending") && (
              <Button
                type="button"
                variant="destructive"
                disabled={cancelling}
                loading={cancelling}
                onClick={() => setCancelOpen(true)}
                className="min-h-[44px]"
              >
                <XCircle size={16} />
                {t("cancel")}
              </Button>
            )}
          </div>
        </div>
      )}

      {cancelOpen && (resolvedItinerary || resolvedBooking) ? (
        <CancelBookingDialog
          reference={(resolvedItinerary ?? resolvedBooking)!.reference}
          contact={manageContact}
          cancelling={cancelling}
          onConfirm={() => void handleCancel()}
          onClose={() => setCancelOpen(false)}
        />
      ) : null}

      {!embedded && savedBookings.length > 0 && (
        <section id="recent" className="mt-10">
          <h2 className="font-heading text-lg font-medium text-foreground">
            Your recent bookings
          </h2>
          <div className="mt-3 space-y-3">
            {savedBookings.map((b) => (
              <div
                key={b.reference}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4"
              >
                <div>
                  <div className="tabular-nums text-sm font-medium text-foreground">
                    {b.reference} · {rideName(b.tickets[0]) ?? "Intercity Bus"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {b.tickets[0]?.departureAt
                      ? `${formatDate(b.tickets[0].departureAt, locale)} · ${formatTime(b.tickets[0].departureAt, locale)}`
                      : formatDate(b.createdAt, locale)}{" "}
                    · Seats {b.tickets.map((tk) => tk.seatNumber).join(", ")}
                  </div>
                </div>
                {hasUsableTicket(b) && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewTicket(b)}
                  >
                    {t("viewTicket")}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </Shell>
  );
}
