"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { CreditCard, DeviceMobile } from "@phosphor-icons/react";
import type { Control, UseFormSetValue } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { CheckoutPhoneField } from "@/components/checkout/CheckoutPhoneField";
import { Input } from "@/components/ui/input";
import type { PaymentMethod, PaymentProvider } from "@/lib/types";
import { cn, formatXAF } from "@/lib/utils";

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
  /** When true, copy explains reservation-fee payment instead of full fare. */
  reserveMode?: boolean;
  paymentPhoneInputId?: string;
};

function formatCardNumberInput(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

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
  payableMinor,
  locale,
  reserveMode = false,
  paymentPhoneInputId = "paymentPhone",
}: CheckoutPaymentSectionProps) {
  const t = useTranslations("checkout");
  const isMobileMoney = paymentMethod === "mobile_money";
  const isCard = paymentMethod === "card";
  const isOrange = paymentProvider === "orange_money";

  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-heading text-base font-semibold text-foreground sm:text-xl">
          {reserveMode ? t("modeHold") : t("paymentTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {reserveMode ? t("payReservationFee") : t("payToConfirm")}
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label={t("paymentTitle")}
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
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
                "flex min-h-[72px] flex-col items-start gap-2 rounded-xl border px-3.5 py-3 text-left transition-colors",
                active
                  ? "border-primary-500 bg-primary-500/5 shadow-xs ring-1 ring-primary-500/30"
                  : "border-border bg-card hover:border-primary-500/40 hover:bg-muted/40"
              )}
            >
              <div className="flex w-full items-center gap-2">
                {opt.logos.map((logo) => (
                  <Image
                    key={logo.src}
                    src={logo.src}
                    alt={logo.alt}
                    width={56}
                    height={24}
                    className="h-6 w-auto object-contain"
                  />
                ))}
              </div>
              <div>
                <div className="text-[13px] font-semibold text-foreground">
                  {opt.title}
                </div>
                <div className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
                  {opt.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {isMobileMoney ? (
        <div
          className={cn(
            "space-y-3 rounded-xl border p-4 sm:p-5",
            isOrange
              ? "border-orange-200/80 bg-orange-50/50 dark:border-orange-900/50 dark:bg-orange-950/20"
              : "border-yellow-200/80 bg-yellow-50/40 dark:border-yellow-900/40 dark:bg-yellow-950/20"
          )}
        >
          <div className="flex items-start gap-2.5">
            <DeviceMobile
              size={20}
              weight="duotone"
              className={cn(
                "mt-0.5 shrink-0",
                isOrange ? "text-orange-600" : "text-yellow-700 dark:text-yellow-400"
              )}
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {isOrange ? t("orangeMoney") : t("mtnMomo")}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("momoPromptHint", {
                  amount: formatXAF(payableMinor, locale),
                  provider: isOrange ? "Orange Money" : "MTN MoMo",
                })}
              </p>
            </div>
          </div>

          <FormField
            control={control}
            name="paymentPhone"
            render={({ field, fieldState }) => (
              <FormItem>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <FormLabel required className="font-medium text-foreground">
                    {isOrange ? t("orangePhoneLabel") : t("mtnPhoneLabel")}
                  </FormLabel>
                  {contactPhone ? (
                    <button
                      type="button"
                      onClick={() => {
                        setValue("paymentPhone", contactPhone);
                        onClearPhoneError();
                      }}
                      className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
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
                  />
                </FormControl>
                {paymentPhoneError || fieldState.error ? (
                  <FormMessage>{paymentPhoneError || undefined}</FormMessage>
                ) : (
                  <FormDescription>{t("momoPhoneHint")}</FormDescription>
                )}
              </FormItem>
            )}
          />
        </div>
      ) : null}

      {isCard ? (
        <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex items-start gap-2.5">
            <CreditCard
              size={20}
              weight="duotone"
              className="mt-0.5 shrink-0 text-primary-500"
            />
            <div>
              <p className="text-sm font-semibold text-foreground">
                {t("card")}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("cardPayHint", {
                  amount: formatXAF(payableMinor, locale),
                })}
              </p>
            </div>
          </div>

          <FormField
            control={control}
            name="cardNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>{t("cardNumber")}</FormLabel>
                <FormControl>
                  <Input
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={field.value ?? ""}
                    onChange={(e) =>
                      field.onChange(formatCardNumberInput(e.target.value))
                    }
                    inputMode="numeric"
                    autoComplete="cc-number"
                    placeholder="•••• •••• •••• ••••"
                    className="h-11 rounded-lg font-mono tracking-wider"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-3 gap-2.5">
            <FormField
              control={control}
              name="cardExpiryMonth"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>{t("cardExpiryMonth")}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      inputMode="numeric"
                      autoComplete="cc-exp-month"
                      placeholder="MM"
                      maxLength={2}
                      className="h-11 rounded-lg text-center font-mono"
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name="cardExpiryYear"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>{t("cardExpiryYear")}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      inputMode="numeric"
                      autoComplete="cc-exp-year"
                      placeholder="YY"
                      maxLength={4}
                      className="h-11 rounded-lg text-center font-mono"
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name="cardCvv"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>{t("cardCvv")}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="password"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      placeholder="•••"
                      maxLength={4}
                      className="h-11 rounded-lg text-center font-mono"
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}
