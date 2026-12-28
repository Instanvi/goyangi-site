"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import type { Control, UseFormSetValue } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { CheckoutPhoneField } from "@/components/checkout/CheckoutPhoneField";
import { CardPaymentFields } from "@/features/bookings/components/card-payment-fields";
import type { PaymentMethod, PaymentProvider } from "@/lib/types";
import { cn } from "@/lib/utils";

export type CheckoutPaymentFormValues = {
  paymentPhone?: string;
  cardNumber?: string;
  cardExpiryMonth?: string;
  cardExpiryYear?: string;
  cardCvv?: string;
};

export type PaymentOption = {
  key: string;
  method: PaymentMethod;
  provider: PaymentProvider;
  title: string;
  desc: string;
  logos: { src: string; alt: string }[];
};

type CheckoutPaymentSectionProps = {
  control: Control<CheckoutPaymentFormValues>;
  setValue: UseFormSetValue<CheckoutPaymentFormValues>;
  paymentMethod: PaymentMethod;
  paymentProvider: PaymentProvider;
  paymentOptions: PaymentOption[];
  onSelect: (method: PaymentMethod, provider: PaymentProvider) => void;
  paymentPhoneError: string | null;
  onClearPhoneError: () => void;
  contactPhone?: string | null;
  payableMinor: number;
  locale: string;
  reserveMode?: boolean;
  paymentPhoneInputId?: string;
  /** Paid reservation validity after fee settles (hours). */
  reservationHoldHours?: number | null;
};

export function CheckoutPaymentSection({
  control,
  setValue,
  paymentMethod,
  paymentProvider,
  paymentOptions,
  onSelect,
  paymentPhoneError,
  onClearPhoneError,
  contactPhone,
  reserveMode = false,
  paymentPhoneInputId = "paymentPhone",
  reservationHoldHours,
}: CheckoutPaymentSectionProps) {
  const t = useTranslations("checkout");
  const isMobileMoney = paymentMethod === "mobile_money";
  const isCard = paymentMethod === "card";
  const holdHours =
    reservationHoldHours && reservationHoldHours > 0
      ? reservationHoldHours
      : 24;

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-medium text-black">
          {reserveMode ? t("modeHold") : t("paymentTitle")}
        </h2>
        <p className="mt-1 text-sm font-normal text-neutral-600">
          {reserveMode
            ? t("payReservationFeeShort", { hours: holdHours })
            : t("payToConfirmShort")}
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label={t("paymentTitle")}
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {paymentOptions.map((opt) => {
          const active =
            paymentMethod === opt.method && paymentProvider === opt.provider;
          return (
            <button
              key={opt.key}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                onSelect(opt.method, opt.provider);
                onClearPhoneError();
              }}
              className={cn(
                "inline-flex h-12 items-center gap-2 rounded-md border px-3 text-sm font-medium text-foreground transition-colors",
                active
                  ? "border-primary-500 ring-1 ring-primary-500"
                  : "border-border hover:border-neutral-400"
              )}
            >
              {opt.logos.map((logo) => (
                <Image
                  key={logo.src}
                  src={logo.src}
                  alt=""
                  width={48}
                  height={20}
                  className="h-5 w-auto object-contain"
                />
              ))}
              <span className="whitespace-nowrap">{opt.title}</span>
            </button>
          );
        })}
      </div>

      {isMobileMoney ? (
        <FormField
          control={control}
          name="paymentPhone"
          render={({ field, fieldState }) => (
            <FormItem>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <FormLabel required className="font-medium text-black">
                  {t("phone")}
                </FormLabel>
                {contactPhone ? (
                  <button
                    type="button"
                    onClick={() => {
                      setValue("paymentPhone", contactPhone);
                      onClearPhoneError();
                    }}
                    className="text-sm font-medium text-black underline-offset-2 hover:underline"
                  >
                    {t("useContactPhone")}
                  </button>
                ) : null}
              </div>
              <FormControl>
                <CheckoutPhoneField
                  id={paymentPhoneInputId}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={
                    Boolean(fieldState.error) || Boolean(paymentPhoneError)
                  }
                  onValueChange={onClearPhoneError}
                  className="h-12"
                />
              </FormControl>
              {paymentPhoneError || fieldState.error ? (
                <FormMessage>{paymentPhoneError || undefined}</FormMessage>
              ) : null}
            </FormItem>
          )}
        />
      ) : null}

      {isCard ? <CardPaymentFields control={control} /> : null}
    </section>
  );
}
