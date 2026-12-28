"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  buildPaymentOptions,
  checkoutPaymentSchema,
  type CheckoutPaymentValues,
} from "@/features/bookings/lib/payment-options";
import { getAccountPromocodes } from "@/lib/api/auth";

export function useCheckoutPaymentForm(contactPhone: string | undefined) {
  const t = useTranslations("checkout");
  const [paymentPhoneError, setPaymentPhoneError] = useState<string | null>(
    null
  );
  const paymentOptions = useMemo(() => buildPaymentOptions(t), [t]);

  const form = useForm<CheckoutPaymentValues>({
    resolver: zodResolver(checkoutPaymentSchema),
    defaultValues: {
      paymentPhone: contactPhone ?? "",
      cardNumber: "",
      cardExpiryMonth: "",
      cardExpiryYear: "",
      cardCvv: "",
    },
  });
  const { getValues, setValue } = form;

  useEffect(() => {
    if (contactPhone && !getValues("paymentPhone")) {
      setValue("paymentPhone", contactPhone);
    }
  }, [contactPhone, getValues, setValue]);

  return { form, paymentOptions, paymentPhoneError, setPaymentPhoneError };
}

export function useCheckoutPromo(userId: string | undefined) {
  const [selectedPromoCode, setSelectedPromoCode] = useState("");
  const { data: accountPromos = [] } = useQuery({
    queryKey: ["account-promocodes", userId],
    queryFn: getAccountPromocodes,
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
  const selectedPromo = accountPromos.find((p) => p.code === selectedPromoCode);

  return {
    accountPromos,
    selectedPromoCode,
    setSelectedPromoCode,
    discountMinor: selectedPromo?.discountMinor ?? 0,
  };
}
