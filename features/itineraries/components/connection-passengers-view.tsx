"use client";

import { useState, useTransition, type FormEvent } from "react";
import { redirect, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useFieldArray, useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { HoldTimer } from "@/components/checkout/HoldTimer";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import {
  BookingBackLink,
  BookingLoading,
} from "@/features/bookings/components/booking-step-layout";
import { useHoldExpiry } from "@/features/bookings/hooks/use-booking-step";
import { useSearchResultsHref } from "@/features/bookings/hooks/use-search-results-href";
import {
  contactDefaults,
  customerFromContact,
  draftFromTraveler,
  firstPassengerError,
  travelerDefaults,
  withContactIdentity,
} from "@/features/bookings/lib/passenger-form";
import {
  ConnectionContactFields,
  ConnectionTravelerCard,
  connectionPassengersSchema,
  type ConnectionPassengersValues,
} from "@/features/itineraries/components/connection-traveler-card";
import { useConnectionFare } from "@/features/itineraries/hooks/use-connection-fare";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import { formatXAF } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { useBookingStore } from "@/store/booking";

export default function ConnectionPassengersPage() {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const router = useRouter();
  const [isCheckoutPending, startCheckoutTransition] = useTransition();
  const authUser = useAuthStore((s) => s.user);

  const {
    selectedConnection,
    leg1Seats,
    leg2Seats,
    passengerCount,
    customer,
    passengersDraft,
    sameAsContact: storedSameAsContact,
    setCustomer,
    setPassengersDraft,
  } = useBookingStore();

  const { holdExpiresAt, holdExpired, markHoldExpired } = useHoldExpiry();
  const hydrated = useBookingStoreHydrated();
  const searchHref = useSearchResultsHref();
  const [sameAsContact, setSameAsContact] = useState(storedSameAsContact);

  const pax = Math.max(1, passengerCount);
  const fare = useConnectionFare(selectedConnection, leg1Seats, leg2Seats, pax);
  const defaults = contactDefaults(customer, authUser);

  const form = useForm<ConnectionPassengersValues>({
    resolver: zodResolver(connectionPassengersSchema),
    defaultValues: {
      ...defaults,
      travelers: Array.from({ length: pax }, (_, idx) =>
        travelerDefaults(passengersDraft[idx], idx === 0 ? defaults : undefined)
      ),
    },
  });

  const { control, handleSubmit, getValues, setValue, setFocus } = form;
  const { fields } = useFieldArray({ control, name: "travelers" });

  if (!hydrated) return <BookingLoading />;

  if (!selectedConnection || leg1Seats.length === 0 || leg2Seats.length === 0) {
    redirect(searchHref);
  }

  const seatsHref = `/${locale}/booking/connection/seats?pax=${pax}`;
  if (leg1Seats.length < pax || leg2Seats.length < pax) {
    redirect(seatsHref);
  }

  const [leg1, leg2] = selectedConnection.legs;

  const copyContactOntoFirstTraveler = () => {
    const contact = getValues();
    const options = { shouldValidate: false };
    setValue("travelers.0.firstName", contact.contactFirstName, options);
    setValue("travelers.0.lastName", contact.contactLastName, options);
    setValue("travelers.0.phone", contact.contactPhone, options);
  };

  const onSubmit = (data: ConnectionPassengersValues) => {
    if (sameAsContact && data.travelers.length > 0) {
      data.travelers[0] = withContactIdentity(data.travelers[0], data);
    }

    setCustomer(customerFromContact(data, locale));
    // Person-centric draft: seats stay on leg1Seats[i] / leg2Seats[i]
    setPassengersDraft(
      data.travelers.map((traveler, idx) =>
        draftFromTraveler(traveler, leg1Seats[idx] ?? String(idx + 1))
      ),
      { sameAsContact, notes: "" }
    );

    startCheckoutTransition(() => {
      router.push(`/${locale}/booking/connection/checkout`);
    });
  };

  const onInvalid = (formErrors: FieldErrors<ConnectionPassengersValues>) => {
    const field = firstPassengerError(formErrors, "travelers", sameAsContact);
    if (field) setFocus(field);
    else toast.error(t("errorForm"));
  };

  const submitForm = handleSubmit(onSubmit, onInvalid);

  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (sameAsContact && getValues("travelers").length > 0) {
      copyContactOntoFirstTraveler();
    }
    const leadPhone = getValues("travelers.0.phone");
    if (!getValues("contactPhone")?.trim() && leadPhone?.trim()) {
      setValue("contactPhone", leadPhone);
    }
    void submitForm(event);
  };

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-6 sm:py-8">
      <BookingBackLink href={seatsHref}>{t("backToSeats")}</BookingBackLink>

      <BookingStepper currentStep={3} connection canReachSeats canReachPassengers searchHref={searchHref} />

      <h1 className="font-heading text-lg font-medium text-foreground sm:text-xl">
        {t("passengerTitle")}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {leg1?.origin} → {leg2?.destination} · {formatXAF(fare.bookMinor, locale)} ·{" "}
        {t("passengerCount", { count: pax })}
      </p>
      {pax > 1 ? (
        <p className="mt-2 text-sm text-muted-foreground">{t("connectionSeatHint")}</p>
      ) : null}

      <div className="mt-4">
        <HoldTimer
          holdExpiresAt={holdExpiresAt}
          onExpired={markHoldExpired}
          onReselect={() => router.push(seatsHref)}
        />
      </div>

      <Form {...form}>
        <form className="mt-6 space-y-8" onSubmit={onFormSubmit} noValidate>
          <ConnectionContactFields />

          <section className="space-y-6">
            {fields.map((field, index) => (
              <ConnectionTravelerCard
                key={field.id}
                index={index}
                leg1Seat={leg1Seats[index] ?? "—"}
                leg2Seat={leg2Seats[index] ?? "—"}
                sameAsContact={sameAsContact}
                onSameAsContactChange={(next) => {
                  setSameAsContact(next);
                  if (next) copyContactOntoFirstTraveler();
                }}
              />
            ))}
          </section>

          <Button
            type="submit"
            className="w-full"
            loading={isCheckoutPending}
            disabled={holdExpired}
            aria-busy={isCheckoutPending}
          >
            {t("continueToPayment")}
          </Button>
        </form>
      </Form>
    </main>
  );
}
