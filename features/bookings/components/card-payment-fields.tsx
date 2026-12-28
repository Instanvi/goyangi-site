"use client";

import { useTranslations } from "next-intl";
import type { Control } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { CheckoutPaymentFormValues } from "@/features/bookings/components/checkout-payment-section";
import { digitsOnly, formatCardNumber } from "@/features/bookings/lib/payment-options";

type CardFieldName = Exclude<keyof CheckoutPaymentFormValues, "paymentPhone">;

function CardField({
  control,
  name,
  autoComplete,
  placeholder,
  maxLength,
  type = "text",
  format = digitsOnly,
}: {
  control: Control<CheckoutPaymentFormValues>;
  name: CardFieldName;
  autoComplete: string;
  placeholder: string;
  maxLength: number;
  type?: "text" | "password";
  format?: (value: string) => string;
}) {
  const t = useTranslations("checkout");
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel required className="font-medium text-black">
            {t(name)}
          </FormLabel>
          <FormControl>
            <Input
              {...field}
              value={field.value ?? ""}
              onChange={(e) => field.onChange(format(e.target.value))}
              type={type}
              inputMode="numeric"
              autoComplete={autoComplete}
              placeholder={placeholder}
              maxLength={maxLength}
              className="h-12 rounded-md text-base"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** Card details shared by checkout and trip changes. Needs a surrounding `Form`. */
export function CardPaymentFields({
  control,
}: {
  control: Control<CheckoutPaymentFormValues>;
}) {
  const t = useTranslations("checkout");
  return (
    <div className="space-y-4">
      <CardField
        control={control}
        name="cardNumber"
        autoComplete="cc-number"
        placeholder="•••• •••• •••• ••••"
        maxLength={23}
        format={formatCardNumber}
      />
      <div className="grid grid-cols-3 gap-3">
        <CardField
          control={control}
          name="cardExpiryMonth"
          autoComplete="cc-exp-month"
          placeholder={t("cardExpiryMonth")}
          maxLength={2}
        />
        <CardField
          control={control}
          name="cardExpiryYear"
          autoComplete="cc-exp-year"
          placeholder={t("cardExpiryYear")}
          maxLength={4}
        />
        <CardField
          control={control}
          name="cardCvv"
          autoComplete="cc-csc"
          placeholder="•••"
          maxLength={4}
          type="password"
        />
      </div>
    </div>
  );
}
