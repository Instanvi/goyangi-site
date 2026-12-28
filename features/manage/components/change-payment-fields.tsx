"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import type { UseFormReturn } from "react-hook-form";
import { CheckCircle } from "@phosphor-icons/react";
import { Form } from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import { CardPaymentFields } from "@/features/bookings/components/card-payment-fields";
import type { PaymentOption } from "@/features/bookings/components/checkout-payment-section";
import type { CheckoutPaymentValues } from "@/features/bookings/lib/payment-options";
import { cn } from "@/lib/utils";

export function ChangePaymentFields({
  options,
  selected,
  onSelect,
  phone,
  onPhoneChange,
  cardForm,
}: {
  options: PaymentOption[];
  selected: PaymentOption;
  onSelect: (option: PaymentOption) => void;
  phone: string;
  onPhoneChange: (phone: string) => void;
  cardForm: UseFormReturn<CheckoutPaymentValues>;
}) {
  const t = useTranslations("changeTrip");

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div className="space-y-1.5">
        <p id="changeProvider" className="text-sm font-medium">
          {t("payWith")}
        </p>
        <div
          className={cn(
            "grid gap-2",
            options.length > 2 ? "grid-cols-3" : "grid-cols-2"
          )}
          role="radiogroup"
          aria-labelledby="changeProvider"
        >
          {options.map((opt) => {
            const active = selected.key === opt.key;
            const isCard = opt.method === "card";
            return (
              <button
                key={opt.key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onSelect(opt)}
                className={cn(
                  "relative flex min-w-0 flex-col items-center justify-start gap-1.5 rounded-md border bg-background px-1 pt-3.5 pb-2.5 text-center text-xs font-medium text-foreground transition-colors sm:pt-3 sm:text-sm",
                  active
                    ? "border-primary-500 ring-1 ring-primary-500"
                    : "border-border hover:border-foreground/40"
                )}
              >
                <span className="flex h-7 items-center justify-center gap-1">
                  {opt.logos.map((logo) => (
                    <Image
                      key={logo.src}
                      src={logo.src}
                      alt=""
                      width={isCard ? 40 : 28}
                      height={isCard ? 20 : 28}
                      unoptimized
                      className={cn(
                        "shrink-0 object-contain",
                        isCard
                          ? "h-3 w-auto max-w-full sm:h-4"
                          : "size-7 rounded-full dark:ring-1 dark:ring-white/25"
                      )}
                    />
                  ))}
                </span>
                <span className="leading-tight">{opt.title}</span>
                {active ? (
                  <CheckCircle
                    size={16}
                    weight="fill"
                    className="absolute top-1.5 right-1.5 text-primary-500"
                    aria-hidden
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {selected.method === "card" ? (
        <Form {...cardForm}>
          <CardPaymentFields control={cardForm.control} />
        </Form>
      ) : (
        <div className="space-y-1.5">
          <Label htmlFor="changePhone" className="font-medium">
            {t("phone")}
          </Label>
          <PhoneInput id="changePhone" value={phone} onChange={onPhoneChange} />
        </div>
      )}
    </div>
  );
}
