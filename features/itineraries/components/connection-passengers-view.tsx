"use client";

import { useEffect, useMemo, useState, useTransition, type FormEvent } from "react";
import { redirect, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useFieldArray, useForm, useWatch, type FieldErrors } from "react-hook-form";
import { useQueries } from "@tanstack/react-query";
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
import {
  checkoutSeatMapQuery,
  useHoldExpiry,
} from "@/features/bookings/hooks/use-booking-step";
import { sortTicketCategories } from "@/features/bookings/hooks/use-passengers-fare";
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
  const defaults = contactDefaults(customer, authUser);
  const seatMaps = useQueries({
    queries: [0, 1].map((index) =>
      checkoutSeatMapQuery(selectedConnection?.legs[index]?.tripId)
    ),
  });
  const leg1CategorySource = seatMaps[0]?.data?.ticketCategories;
  const leg2CategorySource = seatMaps[1]?.data?.ticketCategories;
  const leg1Categories = useMemo(
    () => sortTicketCategories(leg1CategorySource),
    [leg1CategorySource]
  );
  const leg2Categories = useMemo(
    () => sortTicketCategories(leg2CategorySource),
    [leg2CategorySource]
  );
  const defaultLeg1CategoryId = leg1Categories[0]?.id ?? "";
  const defaultLeg2CategoryId = leg2Categories[0]?.id ?? "";

  const form = useForm<ConnectionPassengersValues>({
    resolver: zodResolver(connectionPassengersSchema),
    defaultValues: {
      ...defaults,
      travelers: Array.from({ length: pax }, (_, idx) => ({
        ...travelerDefaults(passengersDraft[idx], idx === 0 ? defaults : undefined),
        ticketCategoryIdLeg1: passengersDraft[idx]?.ticketCategoryId ?? "",
        ticketCategoryIdLeg2: passengersDraft[idx]?.leg2TicketCategoryId ?? "",
      })),
    },
  });

  const { control, handleSubmit, getValues, setValue, setFocus } = form;
  const { fields } = useFieldArray({ control, name: "travelers" });
  const watchedTravelers = useWatch({ control, name: "travelers" });
  const leg1CategoryIds = useMemo(
    () =>
      Array.from({ length: pax }, (_, index) =>
        watchedTravelers?.[index]?.ticketCategoryIdLeg1 || defaultLeg1CategoryId
      ),
    [watchedTravelers, pax, defaultLeg1CategoryId]
  );
  const leg2CategoryIds = useMemo(
    () =>
      Array.from({ length: pax }, (_, index) =>
        watchedTravelers?.[index]?.ticketCategoryIdLeg2 || defaultLeg2CategoryId
      ),
    [watchedTravelers, pax, defaultLeg2CategoryId]
  );
  const fare = useConnectionFare(selectedConnection, leg1Seats, leg2Seats, pax, {
    leg1: leg1CategoryIds,
    leg2: leg2CategoryIds,
  });

  useEffect(() => {
    if (!defaultLeg1CategoryId && !defaultLeg2CategoryId) return;
    getValues("travelers").forEach((traveler, index) => {
      if (defaultLeg1CategoryId && !traveler.ticketCategoryIdLeg1) {
        setValue(`travelers.${index}.ticketCategoryIdLeg1`, defaultLeg1CategoryId);
      }
      if (defaultLeg2CategoryId && !traveler.ticketCategoryIdLeg2) {
        setValue(`travelers.${index}.ticketCategoryIdLeg2`, defaultLeg2CategoryId);
      }
    });
  }, [
    defaultLeg1CategoryId,
    defaultLeg2CategoryId,
    getValues,
    setValue,
    pax,
  ]);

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
      data.travelers.map((traveler, idx) => ({
        ...draftFromTraveler(traveler, leg1Seats[idx] ?? String(idx + 1)),
        ticketCategoryId:
          traveler.ticketCategoryIdLeg1 || defaultLeg1CategoryId || undefined,
        leg2TicketCategoryId:
          traveler.ticketCategoryIdLeg2 || defaultLeg2CategoryId || undefined,
      })),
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
                leg1Route={`${leg1?.origin ?? ""} → ${leg1?.destination ?? ""}`}
                leg2Route={`${leg2?.origin ?? ""} → ${leg2?.destination ?? ""}`}
                leg1Categories={leg1Categories}
                leg2Categories={leg2Categories}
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
