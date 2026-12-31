"use client";

import { useState, type RefObject } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { CalendarPlus, ChatCircleDots, Printer, SlidersHorizontal, WhatsappLogo } from "@phosphor-icons/react";
import { downloadTicketCalendar } from "@/features/bookings/lib/ticket-calendar";
import { shareReceiptOnWhatsApp } from "@/features/bookings/lib/share-receipt";

type TicketActionsProps = {
  receiptRef: RefObject<HTMLElement | null>;
  reference: string;
  routeName: string;
  departureAt: string;
  seatsList: string;
  ticketQrLines: string;
  whatsappText: string;
  contact?: string | null;
};

export function TicketActions({
  receiptRef,
  reference,
  routeName,
  departureAt,
  seatsList,
  ticketQrLines,
  whatsappText,
  contact,
}: TicketActionsProps) {
  const t = useTranslations("ticket");
  const locale = useLocale();
  const [sharing, setSharing] = useState(false);
  const manageParams = new URLSearchParams({ ref: reference });
  if (contact) manageParams.set("contact", contact);

  const handleShareWhatsApp = async () => {
    if (!receiptRef.current || sharing) return;
    setSharing(true);
    try {
      const result = await shareReceiptOnWhatsApp({
        element: receiptRef.current,
        filename: `goyanki-${reference}.png`,
        title: t("shareTitle", { reference }),
        text: whatsappText,
      });
      if (result === "downloaded") {
        toast.success(t("shareDownloaded"));
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error(t("shareFailed"));
    } finally {
      setSharing(false);
    }
  };

  return (
    <>
      <div className="no-print mx-auto mt-6 grid w-full max-w-[80mm] grid-cols-1 gap-3">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-medium text-white hover:bg-primary-600"
        >
          <Printer size={18} weight="bold" />
          <span>{t("print")}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleShareWhatsApp()}
          disabled={sharing}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 text-sm font-medium text-white hover:bg-[#15803D] disabled:opacity-70"
        >
          <WhatsappLogo size={18} weight="fill" />
          <span>{sharing ? t("sharing") : t("shareWhatsapp")}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            downloadTicketCalendar({
              reference,
              routeName,
              departureAt,
              seatsList,
              ticketQrLines,
            })
          }
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
        >
          <CalendarPlus size={18} weight="bold" />
          <span>{t("addToCalendar")}</span>
        </button>

        <Link
          href={`/${locale}/manage?${manageParams.toString()}`}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
        >
          <SlidersHorizontal size={18} weight="bold" />
          <span>{t("manageTrip")}</span>
        </Link>

        <Link
          href={`/${locale}/help/chat?ref=${encodeURIComponent(reference)}`}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"
        >
          <ChatCircleDots size={18} weight="bold" />
          <span>{t("getHelp")}</span>
        </Link>
      </div>

      <div className="no-print mt-6 flex flex-wrap justify-center gap-4 text-sm">
        <Link
          href={`/${locale}/account`}
          className="font-medium text-primary-600 hover:underline dark:text-primary-400"
        >
          {t("manageBooking")}
        </Link>
        <span className="text-muted-foreground">·</span>
        <Link
          href={`/${locale}`}
          className="font-medium text-muted-foreground hover:text-foreground"
        >
          {t("bookAnother")}
        </Link>
      </div>
    </>
  );
}
