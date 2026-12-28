import { z } from "zod";
import type { PaymentMethod, PaymentProvider } from "@/lib/types";
import type { PaymentOption } from "@/features/bookings/components/checkout-payment-section";
import { isValidCameroonPhone } from "@/lib/utils";

export const checkoutPaymentSchema = z.object({
  paymentPhone: z.string().optional(),
  cardNumber: z.string().optional(),
  cardExpiryMonth: z.string().optional(),
  cardExpiryYear: z.string().optional(),
  cardCvv: z.string().optional(),
});

export type CheckoutPaymentValues = z.infer<typeof checkoutPaymentSchema>;

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

/** Groups a card number in blocks of four digits. */
export function formatCardNumber(value: string) {
  const digits = digitsOnly(value).slice(0, 19);
  return (digits.match(/.{1,4}/g) ?? []).join(" ");
}

export function buildPaymentOptions(
  t: (key: string) => string
): PaymentOption[] {
  return [
    {
      key: "mtn_momo",
      method: "mobile_money",
      provider: "mtn_momo",
      title: t("mtnMomo"),
      desc: t("mtnDesc"),
      logos: [{ src: "/images/payments/mtn.png", alt: "MTN Mobile Money" }],
    },
    {
      key: "orange_money",
      method: "mobile_money",
      provider: "orange_money",
      title: t("orangeMoney"),
      desc: t("orangeDesc"),
      logos: [{ src: "/images/payments/orange.png", alt: "Orange Money" }],
    },
    {
      key: "flutterwave",
      method: "card",
      provider: "flutterwave",
      title: t("card"),
      desc: t("cardDesc"),
      logos: [
        { src: "/images/payments/visa.png", alt: "Visa" },
        { src: "/images/payments/card.png", alt: "Mastercard / Debit Card" },
      ],
    },
  ];
}

export type CardPayload = {
  number: string;
  expiry_month: string;
  expiry_year: string;
  cvv: string;
};

export function validatePaymentInput(input: {
  values: CheckoutPaymentValues;
  paymentMethod: PaymentMethod;
  paymentProvider: PaymentProvider;
  t: (key: string, values?: Record<string, string>) => string;
}):
  | { ok: true; cardPayload?: CardPayload }
  | { ok: false; field: "phone" | "card"; message: string } {
  if (input.paymentMethod === "mobile_money") {
    const payerPhone = (input.values.paymentPhone || "").trim();
    if (!isValidCameroonPhone(payerPhone)) {
      return {
        ok: false,
        field: "phone",
        message: input.t("errorPayerPhone", {
          provider: input.t(
            input.paymentProvider === "orange_money" ? "orangeMoney" : "mtnMomo"
          ),
        }),
      };
    }
    return { ok: true };
  }

  if (input.paymentMethod === "card") {
    const number = digitsOnly(input.values.cardNumber ?? "");
    const expiry_month = digitsOnly(input.values.cardExpiryMonth ?? "").padStart(
      2,
      "0"
    );
    const expiry_year = digitsOnly(input.values.cardExpiryYear ?? "");
    const cvv = digitsOnly(input.values.cardCvv ?? "");
    if (
      number.length < 13 ||
      expiry_month.length !== 2 ||
      expiry_year.length < 2 ||
      cvv.length < 3
    ) {
      return {
        ok: false,
        field: "card",
        message: input.t("errorCard"),
      };
    }
    return {
      ok: true,
      cardPayload: { number, expiry_month, expiry_year, cvv },
    };
  }

  return { ok: true };
}
