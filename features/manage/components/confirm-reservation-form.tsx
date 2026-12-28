"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface ConfirmReservationFormProps {
  provider: "mtn_momo" | "orange_money";
  onProviderChange: (provider: "mtn_momo" | "orange_money") => void;
  phone: string;
  onPhoneChange: (phone: string) => void;
  confirming: boolean;
  onConfirm: () => void;
}

export function ConfirmReservationForm({
  provider,
  onProviderChange,
  phone,
  onPhoneChange,
  confirming,
  onConfirm,
}: ConfirmReservationFormProps) {
  const t = useTranslations("manage");

  return (
    <div className="mt-4 space-y-3 border-t border-border pt-4">
      <p className="text-sm font-medium text-foreground">{t("confirmTitle")}</p>
      <p className="text-sm text-muted-foreground">{t("confirmSubtitle")}</p>
      <div className="space-y-1.5">
        <Label className="font-medium">{t("confirmMethodLabel")}</Label>
        <div className="flex flex-wrap gap-2">
          {(["mtn_momo", "orange_money"] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onProviderChange(opt)}
              className={cn(
                "min-h-[40px] rounded-md border px-3 text-xs font-medium transition-colors",
                provider === opt
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background text-foreground hover:border-foreground/40"
              )}
            >
              {opt === "mtn_momo" ? "MTN MoMo" : "Orange Money"}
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
          value={phone}
          onChange={(e) => onPhoneChange(e.target.value)}
          placeholder="+2376XXXXXXXX"
          className="min-h-[42px] text-sm"
        />
      </div>
      <Button
        type="button"
        disabled={confirming}
        loading={confirming}
        onClick={onConfirm}
        className="min-h-[44px] w-full sm:w-auto"
      >
        {t("confirmCta")}
      </Button>
    </div>
  );
}
