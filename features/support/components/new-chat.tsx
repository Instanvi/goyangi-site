"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CaretRight, ChatCircleDots } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { formatDate, formatTime } from "@/lib/utils";
import {
  errorReason,
  useErrorText,
  useGoToChat,
  useOpenChat,
  useTicketPreviews,
} from "../hooks/use-support";
import type { StartChatPayload } from "../types";
import { AgencyPicker } from "./agency-picker";
import { TripList } from "./trip-list";

const rowClass =
  "flex min-h-[52px] w-full items-center gap-3 rounded-lg border border-border px-3 py-2 text-left text-sm transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none";

/** `initialRef` comes from "Get help" on a ticket, and opens that chat straight away. */
export function NewChat({ initialRef }: { initialRef: string }) {
  const t = useTranslations("support");
  const locale = useLocale();
  const [code, setCode] = useState(initialRef);
  const [target, setTarget] = useState<StartChatPayload | null>(
    initialRef ? { recipient: "agency", code: initialRef } : null,
  );
  const goToChat = useGoToChat();
  const errorText = useErrorText();
  const { data, error, isFetching, refetch } = useOpenChat(target);
  const targetCode = target && "code" in target ? target.code : undefined;

  useEffect(() => {
    if (data) goToChat(data, targetCode);
  }, [data, targetCode, goToChat]);

  const askWhichBus = Boolean(targetCode) && errorReason(error) === "trip_required";
  const buses = useTicketPreviews(askWhichBus && targetCode ? [targetCode] : [])[0]?.trips ?? [];

  const open = (next: StartChatPayload) => {
    // Asking again for the same chat after a failure.
    if (JSON.stringify(next) === JSON.stringify(target)) void refetch();
    else setTarget(next);
  };

  if (isFetching || data) {
    return (
      <div role="status" className="flex flex-1 items-center justify-center gap-2 p-6 text-sm text-muted-foreground">
        <Spinner />
        {t("opening")}
      </div>
    );
  }

  if (askWhichBus && targetCode) {
    return (
      <div className="mx-auto w-full max-w-lg flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
        <h2 className="font-heading text-lg font-medium">{t("whichBus")}</h2>
        {buses.length === 0 ? <Spinner /> : null}
        <div className="space-y-2">
          {buses.map((trip) => (
            <button
              key={trip.tripId}
              type="button"
              className={rowClass}
              onClick={() => open({ recipient: "agency", code: targetCode, tripId: trip.tripId })}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-foreground">
                  {trip.origin} → {trip.destination}
                </span>
                <span className="block text-muted-foreground">
                  {trip.operatorName} · {formatDate(trip.departureAt, locale)},{" "}
                  {formatTime(trip.departureAt, locale)}
                </span>
              </span>
              <CaretRight size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
            </button>
          ))}
        </div>
        <Button variant="ghost" size="sm" onClick={() => setTarget(null)}>
          {t("back")}
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
      <div>
        <h2 className="font-heading text-lg font-medium">{t("newChat")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("newChatDesc")}</p>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">
          {errorText(error)}
        </p>
      ) : null}

      <button type="button" className={rowClass} onClick={() => open({ recipient: "goyanki" })}>
        <ChatCircleDots size={20} aria-hidden="true" className="shrink-0 text-primary-600" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-foreground">{t("goyankiSupport")}</span>
          <span className="block text-muted-foreground">{t("goyankiDesc")}</span>
        </span>
        <CaretRight size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      </button>

      <AgencyPicker onPick={(locationId) => open({ recipient: "agency", locationId })} />

      <section className="space-y-3">
        <h3 className="text-sm font-medium">{t("aboutTrip")}</h3>
        <TripList onPick={(reference) => open({ recipient: "agency", code: reference })} />
        <form
          className="space-y-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            const value = code.trim().toUpperCase();
            if (value) open({ recipient: "agency", code: value });
          }}
        >
          <label htmlFor="support-ref" className="text-sm text-muted-foreground">
            {t("reference")}
          </label>
          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              <Input
                id="support-ref"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={t("referencePlaceholder")}
                maxLength={48}
                autoComplete="off"
                autoCapitalize="characters"
              />
            </div>
            <Button type="submit" disabled={!code.trim()}>
              {t("continue")}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
