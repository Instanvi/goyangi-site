"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { isCompleteVerifyCode } from "@/components/manage/VerifyCodeOtpInput";
import {
  cancelOnlineBooking,
  confirmOnlineReservation,
  verifyOnlineBookingCode,
} from "@/features/bookings/api/bookings.service";
import { ReturnTripPrompt } from "@/features/bookings/components/return-trip-prompt";
import { PAYMENT_POLL_MS } from "@/features/bookings/constants";
import { bookingResponseFromDetail } from "@/features/bookings/lib/booking-response";
import {
  cancelItinerary,
  confirmItinerary,
} from "@/features/itineraries/api/itineraries.service";
import type { ItineraryDetail } from "@/features/itineraries/types";
import { CancelBookingDialog } from "@/features/manage/components/cancel-booking-dialog";
import {
  LookupForm,
  ManageTabs,
  VerifyForm,
} from "@/features/manage/components/manage-forms";
import {
  ManagedBookingCard,
  RecentBookings,
} from "@/features/manage/components/managed-booking-card";
import { ManagedItineraryCard } from "@/features/manage/components/managed-itinerary-card";
import { VerifyResultCard } from "@/features/manage/components/verify-result-card";
import {
  DEFAULT_CANCEL_REASON,
  createLookupSchema,
  createVerifySchema,
  isValidContact,
  lookupByRef,
  verifyKindFor,
  type LookupValues,
  type ManageMode,
  type VerifyKind,
  type VerifyValues,
} from "@/features/manage/lib/manage";
import type {
  BookingChange,
  OnlineBookingDetail,
  OnlineBookingVerifyResult,
} from "@/lib/types";
import { isValidPhone, normalizeContact, normalizePhone } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { useBookingStore } from "@/store/booking";

const RescheduleFlow = dynamic(
  () => import("@/features/manage/components/reschedule-flow").then((m) => m.RescheduleFlow),
  { ssr: false }
);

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
  const { savedBookings, setLatestBookingResponse, upsertSavedBooking } =
    useBookingStore();

  const urlRef = (searchParams.get("ref") ?? "").trim().toUpperCase();
  const urlCode = (searchParams.get("code") ?? "").trim().toUpperCase();
  const urlContact = (
    searchParams.get("contact") ??
    authUser?.phoneNumber ??
    authUser?.email ??
    ""
  ).trim();
  const urlAction = (searchParams.get("action") ?? "").trim().toLowerCase();
  const autoVerifyCode = urlCode || urlRef;
  const initialMode: ManageMode =
    forcedMode ??
    (urlCode || (!urlRef && !urlContact && urlAction === "verify")
      ? "verify"
      : "lookup");

  const [mode, setMode] = useState<ManageMode>(initialMode);
  const [verifyKind, setVerifyKind] = useState<VerifyKind>(() =>
    verifyKindFor(autoVerifyCode)
  );
  const returningFromChange = urlAction === "change" && Boolean(urlRef);
  const [changingRef, setChangingRef] = useState<string | null>(
    returningFromChange ? urlRef : null
  );
  const [resumeChange, setResumeChange] = useState(returningFromChange);
  const [cancelling, setCancelling] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmProvider, setConfirmProvider] = useState<"mtn_momo" | "orange_money">(
    "mtn_momo"
  );
  const [confirmPhone, setConfirmPhone] = useState(authUser?.phoneNumber ?? "");
  const [booking, setBooking] = useState<OnlineBookingDetail | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryDetail | null>(null);
  const [verifyResult, setVerifyResult] = useState<OnlineBookingVerifyResult | null>(
    null
  );
  const [notFound, setNotFound] = useState<string | null>(null);

  const lookupSchema = useMemo(
    () =>
      createLookupSchema({
        reference: t("errorReference"),
        contact: t("errorContact"),
        contactInvalid: t("errorContactInvalid"),
      }),
    [t]
  );
  const verifySchema = useMemo(() => createVerifySchema(t("errorVerifyCode")), [t]);

  const form = useForm<LookupValues>({
    resolver: zodResolver(lookupSchema),
    defaultValues: { reference: urlRef, contact: urlContact },
  });
  const verifyForm = useForm<VerifyValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: { code: autoVerifyCode },
  });

  const autoLookup = useQuery({
    queryKey: ["manage-lookup", urlRef, urlContact],
    queryFn: () => lookupByRef(urlRef, normalizeContact(urlContact)),
    enabled:
      mode === "lookup" &&
      urlRef.length >= 4 &&
      urlContact.length >= 5 &&
      isValidContact(urlContact),
    // Follow a payment until it settles.
    refetchInterval: (query) =>
      query.state.data?.found?.status === "pending" ? PAYMENT_POLL_MS : false,
    retry: 2,
    retryDelay: 1500,
    staleTime: 30_000,
  });

  const autoVerify = useQuery({
    queryKey: ["manage-verify", autoVerifyCode],
    queryFn: () => verifyOnlineBookingCode(autoVerifyCode),
    enabled:
      mode === "verify" &&
      isCompleteVerifyCode(verifyKindFor(autoVerifyCode), autoVerifyCode),
    retry: false,
    staleTime: 15_000,
  });

  const resolvedBooking =
    booking ?? (autoLookup.data?.kind === "booking" ? autoLookup.data.found : null);
  const resolvedItinerary =
    itinerary ??
    (autoLookup.data?.kind === "itinerary" ? autoLookup.data.found : null);
  const resolvedVerify = verifyResult ?? autoVerify.data ?? null;
  const lookupFailure =
    notFound ??
    (autoLookup.isError && !resolvedBooking && !resolvedItinerary
      ? autoLookup.error instanceof Error
        ? autoLookup.error.message
        : t("notFound")
      : null);

  const loading =
    form.formState.isSubmitting ||
    verifyForm.formState.isSubmitting ||
    autoLookup.isFetching ||
    autoVerify.isFetching;

  const clearResults = () => {
    setNotFound(null);
    setBooking(null);
    setItinerary(null);
    setVerifyResult(null);
    setChangingRef(null);
  };

  const onLookup = form.handleSubmit(async (values) => {
    clearResults();
    try {
      const result = await lookupByRef(
        values.reference.trim().toUpperCase(),
        normalizeContact(values.contact)
      );
      if (!result.found) {
        setNotFound(t("notFound"));
      } else if (result.kind === "itinerary") {
        setItinerary(result.found);
      } else {
        setBooking(result.found);
      }
    } catch (err) {
      setNotFound(err instanceof Error ? err.message : t("notFound"));
    }
  });

  const onVerify = verifyForm.handleSubmit(async (values) => {
    clearResults();
    try {
      const result = await verifyOnlineBookingCode(values.code);
      setVerifyResult(result);
      if (!result.found) setNotFound(t("verifyNotFound"));
    } catch (err) {
      setNotFound(err instanceof Error ? err.message : t("verifyNotFound"));
    }
  });

  const bookingContact =
    resolvedBooking?.customer?.phone || resolvedBooking?.customer?.email || "";
  const manageContact = normalizeContact(form.getValues("contact") || bookingContact);

  const runConfirm = async (pay: (phoneNumber: string) => Promise<void>) => {
    const phone = normalizePhone(confirmPhone.trim());
    if (!isValidPhone(phone)) {
      toast.error(t("confirmPhoneInvalid"));
      return;
    }
    setConfirming(true);
    try {
      await pay(phone);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("confirmFailed"));
    } finally {
      setConfirming(false);
    }
  };

  const handleConfirmReservation = () => {
    if (!resolvedBooking?.reservationActive) return;
    const contact = form.getValues("contact").trim() || bookingContact;
    void runConfirm(async (phoneNumber) => {
      const response = await confirmOnlineReservation(resolvedBooking.reference, {
        contact,
        payment: {
          method: "mobile_money",
          provider: confirmProvider,
          phoneNumber,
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
      if (tripId) router.push(`/${locale}/booking/${tripId}/ticket`);
    });
  };

  const handlePayItinerary = () => {
    if (!resolvedItinerary) return;
    void runConfirm(async (phoneNumber) => {
      await confirmItinerary(resolvedItinerary.reference, {
        contact: manageContact,
        payment: { method: "mobile_money", provider: confirmProvider, phoneNumber },
      });
      toast.success(t("confirmStarted"));
      // Hand over to the URL lookup, which follows the payment until it settles.
      setItinerary(null);
      const params = new URLSearchParams({
        ref: resolvedItinerary.reference,
        contact: manageContact,
      });
      router.replace(`/${locale}/manage?${params.toString()}`);
    });
  };

  const handleCancel = async ({ reason, ticketIds }: { reason: string; ticketIds?: string[] }) => {
    if (!resolvedBooking && !resolvedItinerary) return;
    setCancelling(true);
    const input = {
      contact: manageContact,
      reason: reason || DEFAULT_CANCEL_REASON,
    };
    try {
      if (resolvedItinerary) {
        setItinerary(await cancelItinerary(resolvedItinerary.reference, input));
      } else if (resolvedBooking) {
        const updated =
          (await cancelOnlineBooking(resolvedBooking.reference, { ...input, ticketIds })) ?? {
            ...resolvedBooking,
            status: "cancelled" as const,
            cancelledAt: new Date().toISOString(),
            cancelReason: input.reason,
            tickets: resolvedBooking.tickets.map((tk) => ({
              ...tk,
              status: "cancelled" as const,
            })),
          };
        setBooking(updated);
        upsertSavedBooking(updated);
      }
      toast.info(ticketIds ? t("cancelSeatsDone") : t("cancelConfirm"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("cancelFailed"));
    } finally {
      setCancelOpen(false);
      setCancelling(false);
    }
  };

  const handleViewTicket = (b: OnlineBookingDetail) => {
    setLatestBookingResponse(bookingResponseFromDetail(b));
    const tripId = (b.tickets.find((tk) => tk.status === "valid") ?? b.tickets[0])?.tripId;
    router.push(`/${locale}/booking/${tripId ?? "trip"}/ticket`);
  };

  const handleChanged = (updated: OnlineBookingDetail) => {
    setBooking(updated);
    upsertSavedBooking(updated);
  };
  const latestChange = resolvedBooking?.changes?.reduce<BookingChange | null>(
    (latest, c) => (!latest || c.createdAt > latest.createdAt ? c : latest),
    null
  );
  const showChangeFlow = Boolean(
    resolvedBooking &&
      changingRef === resolvedBooking.reference &&
      (!resumeChange || latestChange)
  );

  const confirmProps = {
    provider: confirmProvider,
    onProviderChange: setConfirmProvider,
    phone: confirmPhone,
    onPhoneChange: setConfirmPhone,
    confirming,
  };
  const cancelProps = { cancelling, onCancel: () => setCancelOpen(true) };
  const Shell = embedded ? "div" : "main";

  return (
    <Shell
      className={
        embedded
          ? "w-full"
          : `mx-auto w-full ${showChangeFlow ? "max-w-5xl" : "max-w-3xl"} px-4 pb-24 pt-8 sm:px-6 lg:px-8`
      }
    >
      {!embedded && forcedMode !== "verify" && !showChangeFlow ? (
        <ReturnTripPrompt className="mb-6" />
      ) : null}
      {!embedded && !showChangeFlow ? (
        <div className="mb-6">
          <h1 className="font-heading text-xl font-medium text-foreground">
            {forcedMode === "verify" ? t("verifyPageTitle") : t("title")}
          </h1>
          {forcedMode === "verify" ? null : (
            <p className="mt-1.5 text-sm text-muted-foreground">{t("subtitle")}</p>
          )}
        </div>
      ) : null}

      {!forcedMode && !showChangeFlow ? (
        <ManageTabs
          className="mb-6"
          label={t("modeLabel")}
          value={mode}
          options={[
            { value: "lookup", label: t("modeLookup") },
            { value: "verify", label: t("modeVerify") },
          ]}
          onChange={(next) => {
            setMode(next);
            setNotFound(null);
            if (next === "lookup") {
              setVerifyResult(null);
            } else {
              setBooking(null);
              setItinerary(null);
            }
          }}
        />
      ) : null}

      {showChangeFlow ? null : mode === "lookup" ? (
        <LookupForm form={form} loading={loading} onSubmit={onLookup} />
      ) : (
        <VerifyForm
          form={verifyForm}
          kind={verifyKind}
          loading={loading}
          onSubmit={onVerify}
          onKindChange={(next) => {
            setVerifyKind(next);
            verifyForm.reset({ code: "" });
            setNotFound(null);
            setVerifyResult(null);
          }}
        />
      )}

      {lookupFailure && (
        <div className="mt-6 text-sm font-medium text-red-700 dark:text-red-300">
          {lookupFailure}
        </div>
      )}

      {resolvedVerify?.found ? <VerifyResultCard result={resolvedVerify} /> : null}

      {mode === "verify" ? (
        <ul className="mt-10 list-disc space-y-2.5 border-t border-border pt-8 pl-5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          <li>{t("verifyTip1")}</li>
          <li>{t("verifyTip2")}</li>
          <li>{t("verifyTip3")}</li>
        </ul>
      ) : null}

      {resolvedItinerary && (
        <ManagedItineraryCard
          itinerary={resolvedItinerary}
          confirm={{ ...confirmProps, onConfirm: handlePayItinerary }}
          {...cancelProps}
        />
      )}

      {resolvedBooking && showChangeFlow ? (
        <RescheduleFlow
          key={resolvedBooking.reference}
          booking={resolvedBooking}
          contact={manageContact}
          resumeChangeId={resumeChange ? latestChange?.id : null}
          onUpdated={handleChanged}
          onViewTicket={handleViewTicket}
          onClose={() => {
            setChangingRef(null);
            if (resumeChange) {
              setResumeChange(false);
              const params = new URLSearchParams({ ref: urlRef, contact: urlContact });
              router.replace(`/${locale}/manage?${params.toString()}`);
            }
          }}
        />
      ) : resolvedBooking ? (
        <ManagedBookingCard
          booking={resolvedBooking}
          confirm={{ ...confirmProps, onConfirm: handleConfirmReservation }}
          onChangeTrip={() => {
            setResumeChange(false);
            setChangingRef(resolvedBooking.reference);
          }}
          onViewTicket={() => handleViewTicket(resolvedBooking)}
          {...cancelProps}
        />
      ) : null}

      {cancelOpen && (resolvedItinerary || resolvedBooking) ? (
        <CancelBookingDialog
          reference={(resolvedItinerary ?? resolvedBooking)!.reference}
          contact={manageContact}
          tickets={resolvedItinerary ? undefined : resolvedBooking?.tickets}
          cancelling={cancelling}
          onConfirm={(input) => void handleCancel(input)}
          onClose={() => setCancelOpen(false)}
        />
      ) : null}

      {!embedded && !showChangeFlow && savedBookings.length > 0 && (
        <RecentBookings bookings={savedBookings} onViewTicket={handleViewTicket} />
      )}
    </Shell>
  );
}
