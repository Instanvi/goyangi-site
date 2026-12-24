"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { QrCode } from "@phosphor-icons/react";
import type { AccountTicketItem } from "@/lib/types";
import { accountStatusPill } from "@/features/account/lib/status-pill";
import { EmptyAccountState } from "@/features/account/components/empty-account-state";
import { rideName } from "@/features/bookings/lib/ride";
import { cn, formatDate, formatTime, formatXAF } from "@/lib/utils";

interface AccountTicketsTabProps {
  tickets: AccountTicketItem[];
  isLoading: boolean;
}

export function AccountTicketsTab({
  tickets,
  isLoading,
}: AccountTicketsTabProps) {
  const t = useTranslations("account");
  const locale = useLocale();
  const [expandedQrId, setExpandedQrId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl border border-border bg-card"
          />
        ))}
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <EmptyAccountState
        title={t("emptyTickets")}
        subtitle={t("emptyTicketsHint")}
        ctaLabel={t("claimTicket")}
        href={`/${locale}/verify`}
      />
    );
  }

  return (
    <div className="space-y-3">
      {tickets.map((tk) => {
        const isQrOpen = expandedQrId === tk.id;
        return (
          <div
            key={tk.id}
            className="overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-heading text-base font-medium text-foreground">
                    {rideName(tk)}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize",
                      accountStatusPill(tk.status)
                    )}
                  >
                    {tk.status}
                  </span>
                </div>
                <div className="tabular-nums mt-1 text-xs text-muted-foreground">
                  {formatDate(tk.boarding?.at ?? tk.departureAt, locale)} ·{" "}
                  {formatTime(tk.boarding?.at ?? tk.departureAt, locale)} ·{" "}
                  {t("seat")}{" "}
                  <span className="font-medium text-foreground">
                    {tk.seatNumber}
                  </span>{" "}
                  · {formatXAF(tk.fareMinor, locale)}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setExpandedQrId(isQrOpen ? null : tk.id)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 text-xs font-medium text-foreground hover:bg-muted"
              >
                <QrCode size={16} weight="bold" className="text-primary-500" />
                <span>{isQrOpen ? t("hideQr") : t("showQr")}</span>
              </button>
            </div>

            {isQrOpen ? (
              <div className="mt-4 flex flex-col items-center border-t border-dashed border-border pt-4">
                <div className="rounded-xl border border-border bg-white p-3">
                  <QRCodeSVG value={tk.qrCode} size={136} level="M" />
                </div>
                <span className="tabular-nums mt-2 text-xs font-medium text-foreground">
                  {tk.qrCode}
                </span>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
