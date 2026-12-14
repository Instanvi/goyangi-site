"use client";

import { redirect, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useCreateItinerary } from "@/features/itineraries/hooks/use-itineraries";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { useBookingStore } from "@/store/booking";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import {
  cn,
  formatXAF,
  generateIdempotencyKey,
  isValidPhone,
  normalizePhone,
} from "@/lib/utils";

const schema = z.object({
  firstName: z.string().min(2, "Enter first name"),
  lastName: z.string().min(2, "Enter last name"),
  phone: z.string().refine(isValidPhone, "Enter a valid phone number"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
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

    const phone = normalizePhone(data.phone);
    const buildPassengers = (seats: string[]) =>
      seats.slice(0, pax).map((seatNumber) => ({
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        phone,
        seatNumber,
      }));

    const customerPayload = {
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      phone,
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
                phoneNumber: phone,
                returnUrl,
              },
            }
          : {}),
      });

      if (checkoutMode === "book" && !response.payment && !response.checkoutUrl) {
        toast.error(
          response.instructions ||
            "Payment could not be started. Please try again."
        );
        return;
      }

      setLatestItineraryResponse(response);
      if (response.checkoutUrl) {
        window.location.assign(response.checkoutUrl);
        return;
      }
      toast.success(
        response.instructions ||
          `Itinerary ${response.itinerary.reference} created`
      );
      router.push(
        `/${locale}/manage?ref=${encodeURIComponent(response.itinerary.reference)}&contact=${encodeURIComponent(phone)}`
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

      <Form {...form}>
        <form
          className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-5"
          onSubmit={(e) => void onSubmit(e)}
          noValidate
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
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("fullName")}</FormLabel>
                  <FormControl>
                    <Input className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Last name</FormLabel>
                  <FormControl>
                    <Input className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="phone"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{t("phone")}</FormLabel>
                <FormControl>
                  <PhoneInput
                    id="connectionPhone"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={Boolean(fieldState.error)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email (optional)</FormLabel>
                <FormControl>
                  <Input type="email" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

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
      </Form>
    </main>
  );
}
