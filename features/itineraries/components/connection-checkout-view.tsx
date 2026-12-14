"use client";

import { redirect, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useCreateItinerary } from "@/features/itineraries/hooks/use-itineraries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckoutPhoneField } from "@/components/checkout/CheckoutPhoneField";
import { useBookingStore } from "@/store/booking";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import {
  cn,
  formatXAF,
  generateIdempotencyKey,
  isValidPhone,
} from "@/lib/utils";

const schema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  phone: z.string().refine(isValidPhone, "Enter a valid phone number"),
  email: z.string().email().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

export default function ConnectionCheckoutPage() {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const router = useRouter();
  const createItinerary = useCreateItinerary();

  const {
    selectedConnection,
    leg1Seats,
    leg2Seats,
    passengerCount,
    checkoutMode,
    setCheckoutMode,
    paymentMethod,
    paymentProvider,
    idempotencyKey,
    customer,
    setCustomer,
    setLatestItineraryResponse,
  } = useBookingStore();

  const hydrated = useBookingStoreHydrated();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: customer?.firstName ?? "",
      lastName: customer?.lastName ?? "",
      phone: customer?.phone ?? "",
      email: customer?.email ?? "",
    },
  });

  if (!hydrated) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center text-sm text-muted-foreground">
        Loading…
      </main>
    );
  }

  if (!selectedConnection || leg1Seats.length === 0 || leg2Seats.length === 0) {
    redirect(`/${locale}/search`);
  }

  const [leg1, leg2] = selectedConnection.legs;
  const pax = Math.max(1, passengerCount);

  const onSubmit = form.handleSubmit(async (data) => {
    if (!leg1 || !leg2) return;

    const buildPassengers = (seats: string[]) =>
      seats.slice(0, pax).map((seatNumber) => ({
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        phone: data.phone.trim(),
        seatNumber,
      }));

    const customerPayload = {
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      phone: data.phone.trim(),
      email: data.email?.trim() || undefined,
      preferredLanguage: locale.startsWith("fr") ? "fr" : "en",
    };
    setCustomer(customerPayload);

    const returnUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/${locale}/manage`
        : undefined;

    try {
      const response = await createItinerary.mutateAsync({
        channel: "online",
        mode: checkoutMode,
        holdMinutes: 20,
        idempotencyKey: idempotencyKey ?? generateIdempotencyKey(),
        customer: customerPayload,
        legs: [
          {
            legSequence: 1,
            tripId: leg1.tripId,
            passengers: buildPassengers(leg1Seats),
          },
          {
            legSequence: 2,
            tripId: leg2.tripId,
            passengers: buildPassengers(leg2Seats),
          },
        ],
        ...(checkoutMode === "book"
          ? {
              payment: {
                method: paymentMethod,
                provider: paymentProvider,
                phoneNumber: data.phone.trim(),
                returnUrl,
              },
            }
          : {}),
      });

      setLatestItineraryResponse(response);
      if (response.checkoutUrl && typeof window !== "undefined") {
        window.location.href = response.checkoutUrl;
        return;
      }
      toast.success(
        response.instructions ||
          `Itinerary ${response.itinerary.reference} created`
      );
      router.push(
        `/${locale}/manage?ref=${encodeURIComponent(response.itinerary.reference)}&contact=${encodeURIComponent(data.phone.trim())}`
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not create connecting journey. Please try again."
      );
    }
  });

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-6 sm:py-8">
      <h1 className="font-heading text-xl font-bold text-foreground">
        {t("passengerTitle")}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {leg1?.origin} → {leg2?.destination} ·{" "}
        {formatXAF(selectedConnection.grandTotalMinor)}
      </p>

      <form
        className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-5"
        onSubmit={(e) => void onSubmit(e)}
      >
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-border p-1">
          <button
            type="button"
            onClick={() => setCheckoutMode("book")}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-semibold",
              checkoutMode === "book"
                ? "bg-primary-500 text-white"
                : "text-muted-foreground"
            )}
          >
            {t("modePayNow")}
          </button>
          <button
            type="button"
            onClick={() => setCheckoutMode("reserve")}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-semibold",
              checkoutMode === "reserve"
                ? "bg-primary-500 text-white"
                : "text-muted-foreground"
            )}
          >
            {t("modeHold")}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="firstName">{t("fullName")}</Label>
            <Input id="firstName" className="mt-1.5 h-11" {...form.register("firstName")} />
          </div>
          <div>
            <Label htmlFor="lastName">Last name</Label>
            <Input id="lastName" className="mt-1.5 h-11" {...form.register("lastName")} />
          </div>
        </div>

        <div>
          <Label>{t("phone")}</Label>
          <CheckoutPhoneField
            className="mt-1.5"
            control={form.control}
            name="phone"
            id="connectionPhone"
          />
        </div>

        <div>
          <Label htmlFor="email">Email (optional)</Label>
          <Input id="email" type="email" className="mt-1.5 h-11" {...form.register("email")} />
        </div>

        <Button
          type="submit"
          className="w-full"
          loading={createItinerary.isPending}
        >
          {checkoutMode === "book"
            ? t("payNow", {
                amount: formatXAF(selectedConnection.grandTotalMinor),
              })
            : t("holdNow", {
                amount: formatXAF(selectedConnection.grandTotalMinor),
              })}
        </Button>
      </form>
    </main>
  );
}
