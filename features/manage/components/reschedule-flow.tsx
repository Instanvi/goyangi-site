"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle, QrCode } from "@phosphor-icons/react";
import { CountdownPill } from "@/components/checkout/CountdownPill";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { PaymentProgress } from "@/features/bookings/components/payment-progress";
import { useCheckoutPaymentForm } from "@/features/bookings/hooks/use-checkout-form";
import { validatePaymentInput } from "@/features/bookings/lib/payment-options";
import type { RescheduleTrip } from "@/features/manage/api/reschedule.service";
import { ChangePaymentFields } from "@/features/manage/components/change-payment-fields";
import {
  useAbandonReschedule,
  useChangeBlockLabel,
  useReschedule,
  useRescheduleOptions,
  useRescheduleQuote,
  useRescheduleStatus,
} from "@/features/manage/hooks/use-reschedule";
import { dateTime } from "@/features/manage/lib/manage";
import { SeatMap } from "@/features/seats/components/seat-map";
import { SeatMapSkeleton } from "@/features/seats/components/seat-map-skeleton";
import { SEAT_KEYS, useTripSeatsLive } from "@/features/seats/hooks/use-seats";
import { DatePriceStrip } from "@/features/trips/components/date-price-strip";
import { TripCard } from "@/features/trips/components/trip-card";
import { getSaleOptions } from "@/features/trips/lib/origin-bookability";
import type {
  DatePrice,
  OnlineBookingDetail,
  OnlinePaymentInput,
  OnlineTicket,
} from "@/lib/types";
import {
  cn,
  formatXAF,
  generateIdempotencyKey,
  getTodayISO,
  isValidPhone,
  normalizePhone,
  realEmail,
  toISODateString,
} from "@/lib/utils";

type Step = "tickets" | "departure" | "seats" | "review";
const STEPS: Step[] = ["tickets", "departure", "seats", "review"];

const noop = () => {};

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-4", strong && "border-t border-border pt-3")}>
      <dt className={strong ? "font-medium text-foreground" : "text-muted-foreground"}>{label}</dt>
      <dd className={cn("text-right tabular-nums text-foreground", strong && "font-medium")}>
        {value}
      </dd>
    </div>
  );
}

function departureOf(ticket: OnlineTicket) {
  return ticket.boarding?.at ?? ticket.departureAt;
}

export function RescheduleFlow({
  booking,
  contact,
  resumeChangeId,
  onUpdated,
  onViewTicket,
  onClose,
}: {
  booking: OnlineBookingDetail;
  contact: string;
  /** Change to show again after returning from a card payment. */
  resumeChangeId?: string | null;
  onUpdated: (booking: OnlineBookingDetail) => void;
  onViewTicket: (booking: OnlineBookingDetail) => void;
  onClose: () => void;
}) {
  const t = useTranslations("changeTrip");
  const tCheckout = useTranslations("checkout");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const blockLabel = useChangeBlockLabel();
  const reference = booking.reference;

  const [availability] = useState(() => booking.reschedule ?? null);
  const [initialTickets] = useState(() => booking.tickets);
  const states = availability?.tickets ?? [];
  const candidates = initialTickets.filter((tk) => states.some((s) => s.ticketId === tk.id));
  const reasonOf = (id: string) => states.find((s) => s.ticketId === id)?.reason ?? null;
  const changeable = candidates.filter((tk) => !reasonOf(tk.id));

  const [ticketIds, setTicketIds] = useState<string[]>(() =>
    changeable.filter((tk) => tk.tripId === changeable[0]?.tripId).map((tk) => tk.id)
  );
  const [step, setStep] = useState<Step>(candidates.length > 1 ? "tickets" : "departure");
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const [trip, setTrip] = useState<RescheduleTrip | null>(null);
  const [seats, setSeats] = useState<string[]>([]);
  const { form: cardForm, paymentOptions } = useCheckoutPaymentForm(undefined);
  const [optionKey, setOptionKey] = useState(paymentOptions[0].key);
  const option = paymentOptions.find((o) => o.key === optionKey) ?? paymentOptions[0];
  const [phone, setPhone] = useState(
    () => normalizePhone(isValidPhone(contact) ? contact : (booking.customer?.phone ?? ""))
  );
  const [idempotencyKey, setIdempotencyKey] = useState(generateIdempotencyKey);
  const [changeId, setChangeId] = useState<string | null>(
    () =>
      resumeChangeId ??
      booking.changes?.find((c) => c.status === "pending_payment")?.id ??
      null
  );

  const chosen = ticketIds.flatMap((id) => candidates.filter((tk) => tk.id === id));
  const from = chosen[0];
  const today = getTodayISO();
  const currentDay = from ? toISODateString(departureOf(from)) : today;
  const preferredDay = currentDay > today ? currentDay : today;

  const options = useRescheduleOptions(
    reference,
    contact,
    changeId ? undefined : from?.id,
    pickedDay ?? preferredDay
  );
  const days = options.data?.days;
  const datePrices = useMemo<DatePrice[] | undefined>(
    () =>
      days?.map((d) => ({
        date: d.date,
        lowestPriceMinor: d.lowestChangeMinor,
        availableTrips: d.availableTrips,
      })),
    [days]
  );
  // Open on the first day that has departures when the current one has none.
  if (!pickedDay && days?.length && !days.some((d) => d.date === preferredDay)) {
    setPickedDay((days.find((d) => d.date >= preferredDay) ?? days[0]).date);
  }
  const day = pickedDay ?? preferredDay;
  const trips = (options.data?.trips ?? []).filter(
    (item) => toISODateString(item.departureAt) === day
  );

  const seatMap = useTripSeatsLive(trip?.id ?? null, Boolean(trip) && !changeId);

  const quoteInput = useMemo(
    () =>
      step === "review" && trip && !changeId && seats.length === ticketIds.length
        ? {
            contact,
            tripId: trip.id,
            tickets: ticketIds.map((ticketId, i) => ({ ticketId, seatNumber: seats[i] })),
          }
        : null,
    [step, trip, changeId, seats, ticketIds, contact]
  );
  const quote = useRescheduleQuote(reference, quoteInput);
  const submit = useReschedule(reference);
  const abandon = useAbandonReschedule(reference, contact);
  const status = useRescheduleStatus(reference, changeId, contact);
  const result = status.data?.change.id === changeId ? status.data : null;
  const change = result?.change ?? booking.changes?.find((c) => c.id === changeId) ?? null;

  const reported = useRef<string | null>(null);
  useEffect(() => {
    if (!result || result.change.status === "pending_payment") return;
    const key = `${result.change.id}:${result.change.status}`;
    if (reported.current === key) return;
    reported.current = key;
    onUpdated(result.booking);
  }, [result, onUpdated]);

  const toggleTicket = (tk: OnlineTicket, on: boolean) => {
    setTrip(null);
    setSeats([]);
    setTicketIds((current) => {
      if (!on) return current.filter((id) => id !== tk.id);
      const sameTrip = current.filter(
        (id) => candidates.find((c) => c.id === id)?.tripId === tk.tripId
      );
      return [...sameTrip, tk.id];
    });
  };

  const pickTrip = useCallback((next: RescheduleTrip) => {
    setTrip(next);
    setSeats([]);
    setStep("seats");
  }, []);

  const toggleSeat = (seat: string) =>
    setSeats((current) => {
      if (current.includes(seat)) return current.filter((s) => s !== seat);
      if (current.length < ticketIds.length) return [...current, seat];
      return [...current.slice(1), seat];
    });

  const goTo = (next: Step) => {
    setIdempotencyKey(generateIdempotencyKey());
    setStep(next);
  };

  const confirm = async () => {
    if (!quoteInput || !quote.data) return;
    const total = quote.data.totalMinor;
    let payment: OnlinePaymentInput | undefined;
    if (total > 0 && option.method === "card") {
      const check = validatePaymentInput({
        values: cardForm.getValues(),
        paymentMethod: option.method,
        paymentProvider: option.provider,
        t: (key, values) => tCheckout(key as "errorCard", values),
      });
      if (!check.ok) {
        toast.error(check.message);
        return;
      }
      const customer = booking.customer;
      const back = new URLSearchParams({ ref: reference, contact, action: "change" });
      payment = {
        method: "card",
        provider: option.provider,
        card: check.cardPayload,
        email: realEmail(customer?.email) || undefined,
        customerName: customer
          ? `${customer.firstName} ${customer.lastName}`.trim() || undefined
          : undefined,
        returnUrl: `${window.location.origin}/${locale}/manage?${back.toString()}`,
      };
    } else if (total > 0) {
      const phoneNumber = normalizePhone(phone.trim());
      if (!isValidPhone(phoneNumber)) {
        toast.error(t("phoneInvalid"));
        return;
      }
      payment = { method: "mobile_money", provider: option.provider, phoneNumber };
    }
    try {
      const res = await submit.mutateAsync({
        ...quoteInput,
        idempotencyKey,
        expectedTotalMinor: total,
        ...(payment ? { payment } : {}),
      });
      queryClient.setQueryData(["reschedule-status", reference, res.change.id, contact], res);
      setChangeId(res.change.id);
      if (payment?.method === "card") cardForm.reset();
      if (res.change.status === "pending_payment") {
        onUpdated(res.booking);
        if (res.checkoutUrl) window.location.assign(res.checkoutUrl);
      }
    } catch (err) {
      setIdempotencyKey(generateIdempotencyKey());
      toast.error(err instanceof Error ? err.message : t("failed"));
      void quote.refetch();
      void queryClient.invalidateQueries({ queryKey: SEAT_KEYS.map(quoteInput.tripId) });
    }
  };

  const drop = async () => {
    if (!changeId) return;
    try {
      const res = await abandon.mutateAsync(changeId);
      onUpdated(res.booking);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("failed"));
    }
  };

  const retry = () => {
    setChangeId(null);
    setSeats([]);
    goTo(trip ? "seats" : "departure");
  };

  if (changeId) {
    const pending = !change || change.status === "pending_payment";
    const applied = change?.status === "applied";
    const byCard = change?.paymentMethod === "card";
    return (
      <section className="mx-auto mt-6 max-w-xl space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        {applied && change ? (
          <div className="space-y-4 text-center" role="status">
            <CheckCircle size={48} weight="fill" className="mx-auto text-emerald-600" />
            <h2 className="font-heading text-lg font-medium text-foreground">{t("doneTitle")}</h2>
            <p className="text-sm text-muted-foreground">
              {t("doneDetail", { date: dateTime(change.toDepartureAt, locale) })}
            </p>
            <ul className="space-y-1 text-sm text-foreground">
              {change.tickets.map((tk) => (
                <li key={tk.ticketId} className="tabular-nums">
                  {t("seatNumber", { seat: tk.toSeat })} · {tk.newCode}
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-2 sm:flex-row-reverse">
              <Button
                type="button"
                className="min-h-[44px] flex-1"
                onClick={() => onViewTicket(result?.booking ?? booking)}
              >
                <QrCode size={16} weight="bold" />
                {t("viewNewTicket")}
              </Button>
              <Button type="button" variant="secondary" className="min-h-[44px] flex-1" onClick={onClose}>
                {t("backToBooking")}
              </Button>
            </div>
          </div>
        ) : (
          <>
            {change ? (
              <p className="text-center text-sm text-muted-foreground">
                {t("movingTo", {
                  date: dateTime(change.toDepartureAt, locale),
                  amount: formatXAF(change.totalMinor, locale),
                })}
              </p>
            ) : null}
            <PaymentProgress
              phase={pending ? "awaiting" : "failed"}
              paymentPhone={pending && trip && !byCard ? normalizePhone(phone.trim()) : null}
              paymentProvider={byCard ? "flutterwave" : option.provider}
              failureReason={
                change?.status === "expired"
                  ? t("expired")
                  : change?.status === "cancelled"
                    ? t("abandoned")
                    : t("paymentFailed")
              }
            />
            {pending ? (
              <div className="space-y-3 text-center">
                {change?.expiresAt ? (
                  <CountdownPill
                    expiresAt={change.expiresAt}
                    label={(time) => t("heldFor", { time })}
                    className="rounded-full px-3 py-1 text-sm"
                  />
                ) : null}
                {result?.checkoutUrl ? (
                  <div>
                    <a
                      href={result.checkoutUrl}
                      className={buttonVariants({ className: "min-h-[44px] w-full" })}
                    >
                      {t("continueCardPayment")}
                    </a>
                  </div>
                ) : null}
                <p className="text-sm text-muted-foreground">{t("originalStaysValid")}</p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="secondary"
                    className="min-h-[44px] flex-1"
                    loading={abandon.isPending}
                    onClick={() => void drop()}
                  >
                    {t("abandon")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-[44px] flex-1"
                    onClick={onClose}
                  >
                    {t("backToBooking")}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row-reverse">
                {trip ? (
                  <Button type="button" className="min-h-[44px] flex-1" onClick={retry}>
                    {t("tryAgain")}
                  </Button>
                ) : null}
                <Button type="button" variant="secondary" className="min-h-[44px] flex-1" onClick={onClose}>
                  {t("backToBooking")}
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    );
  }

  const firstStep: Step = candidates.length > 1 ? "tickets" : "departure";
  const visibleSteps = STEPS.slice(STEPS.indexOf(firstStep));
  const index = visibleSteps.indexOf(step);
  const back = () => (index > 0 ? goTo(visibleSteps[index - 1]) : onClose());
  const q = quote.data;

  return (
    <section className="mt-6 space-y-5" aria-labelledby="change-trip-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("back")}
            disabled={submit.isPending}
            onClick={back}
          >
            <ArrowLeft size={18} weight="bold" />
          </Button>
          <h2 id="change-trip-title" className="font-heading text-lg font-medium text-foreground">
            {t("title", { reference })}
          </h2>
        </div>
        <ol className="flex flex-wrap gap-1.5 text-xs">
          {visibleSteps.map((s, i) => (
            <li
              key={s}
              aria-current={s === step ? "step" : undefined}
              className={cn(
                "rounded-full px-2.5 py-1 font-medium",
                s === step
                  ? "bg-primary-500 text-white"
                  : i < index
                    ? "bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-300"
                    : "bg-muted text-muted-foreground"
              )}
            >
              {t(`steps.${s}`)}
            </li>
          ))}
        </ol>
      </div>

      {availability?.waived ? (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          {t("waived")}
        </p>
      ) : null}

      {step === "tickets" ? (
        <div className="space-y-2 rounded-2xl border border-border bg-card p-5">
          {candidates.map((tk) => {
            const reason = reasonOf(tk.id);
            const id = `change-ticket-${tk.id}`;
            return (
              <div
                key={tk.id}
                className="flex min-h-[52px] items-center gap-3 rounded-lg border border-border px-3 py-2"
              >
                <Checkbox
                  id={id}
                  aria-labelledby={`${id}-label`}
                  checked={ticketIds.includes(tk.id)}
                  disabled={Boolean(reason)}
                  onCheckedChange={(v) => toggleTicket(tk, v === true)}
                />
                <Label id={`${id}-label`} htmlFor={id} className="flex-1 cursor-pointer text-sm font-normal">
                  <span className="block font-medium text-foreground">
                    {t("seatNumber", { seat: tk.seatNumber })} · {tk.passengerName}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {reason ? blockLabel(reason) : dateTime(departureOf(tk), locale)}
                  </span>
                </Label>
              </div>
            );
          })}
          <Button
            type="button"
            className="mt-3 min-h-[44px] w-full sm:w-auto"
            disabled={ticketIds.length === 0}
            onClick={() => goTo("departure")}
          >
            {t("continue")}
          </Button>
        </div>
      ) : null}

      {step === "departure" ? (
        <div className="space-y-4">
          {from ? (
            <p className="text-sm text-muted-foreground">
              {t("currentDeparture", { date: dateTime(departureOf(from), locale) })}
            </p>
          ) : null}
          <DatePriceStrip
            selectedDay={day}
            minDay={today}
            datePrices={datePrices}
            isLoading={options.isPending}
            onSelect={setPickedDay}
            onPrefetch={noop}
          />
          {options.isError ? (
            <p className="text-sm text-red-700 dark:text-red-300">{options.error.message}</p>
          ) : options.data && !options.data.availability.allowed ? (
            <p className="text-sm text-muted-foreground">
              {blockLabel(options.data.availability.reason, options.data.availability.message)}
            </p>
          ) : options.isPending || options.isPlaceholderData ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : trips.length === 0 ? (
            <p className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
              {t("noDepartures")}
            </p>
          ) : (
            <div className="space-y-3">
              {trips.map((item) => {
                const sale = getSaleOptions({
                  origin: {
                    operatingStatus: item.originOperatingStatus,
                    connectivity: item.originConnectivity,
                  },
                  departureAt: item.tripDepartureAt ?? item.departureAt,
                  allowReservations: false,
                });
                const tooFew = item.seatsAvailable < ticketIds.length;
                return (
                  <TripCard
                    key={item.id}
                    trip={item}
                    pax={ticketIds.length}
                    onSelect={() => pickTrip(item)}
                    priceOverride={{
                      amountMinor: item.estimatedChange.totalMinor,
                      label: t("estimateLabel"),
                      action: (
                        <Button
                          type="button"
                          disabled={!sale.canBook || tooFew}
                          onClick={() => pickTrip(item)}
                          className="h-auto min-h-[44px] w-full whitespace-normal rounded-[5px]"
                        >
                          {!sale.canBook
                            ? t("unavailableOnline")
                            : tooFew
                              ? t("notEnoughSeats")
                              : t("chooseDeparture")}
                        </Button>
                      ),
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {step === "seats" && trip ? (
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium text-foreground">{dateTime(trip.departureAt, locale)}</span>
            <span className="tabular-nums text-muted-foreground" aria-live="polite">
              {t("seatsPicked", { picked: seats.length, total: ticketIds.length })}
            </span>
          </div>
          {seatMap.data ? (
            <SeatMap
              seatMap={seatMap.data}
              selectedSeats={seats}
              onToggleSeat={toggleSeat}
              liveConnected={seatMap.liveConnected}
            />
          ) : seatMap.isError ? (
            <p className="text-sm text-red-700 dark:text-red-300">{t("seatsFailed")}</p>
          ) : (
            <SeatMapSkeleton />
          )}
          <Button
            type="button"
            className="min-h-[44px] w-full sm:w-auto"
            disabled={seats.length !== ticketIds.length}
            onClick={() => goTo("review")}
          >
            {t("continue")}
          </Button>
        </div>
      ) : null}

      {step === "review" ? (
        <div className="mx-auto max-w-xl space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
          {quote.isPending ? (
            <div className="flex justify-center py-6">
              <Spinner />
            </div>
          ) : quote.isError ? (
            <div className="space-y-3">
              <p className="text-sm text-red-700 dark:text-red-300">{quote.error.message}</p>
              <Button type="button" variant="secondary" onClick={() => goTo("seats")}>
                {t("back")}
              </Button>
            </div>
          ) : q ? (
            <>
              <dl className="space-y-2 text-sm">
                <Row label={t("from")} value={dateTime(q.fromDepartureAt, locale)} />
                <Row label={t("to")} value={dateTime(q.toDepartureAt, locale)} />
                {q.tickets.map((tk) => (
                  <Row
                    key={tk.ticketId}
                    label={
                      candidates.find((c) => c.id === tk.ticketId)?.passengerName ??
                      t("seatNumber", { seat: tk.fromSeat })
                    }
                    value={t("seatMove", { from: tk.fromSeat, to: tk.toSeat })}
                  />
                ))}
              </dl>
              <dl className="space-y-2 border-t border-border pt-4 text-sm">
                <Row label={t("changeFee")} value={formatXAF(q.feeMinor, locale)} />
                <Row label={t("fareDifference")} value={formatXAF(q.fareDifferenceMinor, locale)} />
                <Row label={t("total")} value={formatXAF(q.totalMinor, locale)} strong />
              </dl>
              {q.feeMinor > 0 ? (
                <p className="text-xs text-muted-foreground">{t("feeNote")}</p>
              ) : null}

              {q.totalMinor > 0 ? (
                <ChangePaymentFields
                  options={paymentOptions.filter((o) => q.paymentMethods.includes(o.method))}
                  selected={option}
                  onSelect={(o) => setOptionKey(o.key)}
                  phone={phone}
                  onPhoneChange={setPhone}
                  cardForm={cardForm}
                />
              ) : null}

              <Button
                type="button"
                className="min-h-[48px] w-full"
                loading={submit.isPending}
                disabled={quote.isFetching}
                onClick={() => void confirm()}
              >
                {q.totalMinor > 0
                  ? t("pay", { amount: formatXAF(q.totalMinor, locale) })
                  : t("confirm")}
              </Button>
            </>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
