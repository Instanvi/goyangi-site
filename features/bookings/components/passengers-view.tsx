"use client";

import { use, useEffect, useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useFieldArray, useForm, useWatch, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { HoldTimer } from "@/components/checkout/HoldTimer";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import {
  BookingAlert,
  BookingBackLink,
  MobileBookingBar,
  NoSeatsState,
} from "@/features/bookings/components/booking-step-layout";
import { BookingTripSummary } from "@/features/bookings/components/booking-trip-summary";
import {
  BookingForToggle,
  ContactFields,
} from "@/features/bookings/components/passenger-fields";
import { PassengerList } from "@/features/bookings/components/passenger-list";
import { useBookingStep } from "@/features/bookings/hooks/use-booking-step";
import { useSearchResultsHref } from "@/features/bookings/hooks/use-search-results-href";
import {
  sortTicketCategories,
  usePassengersFare,
} from "@/features/bookings/hooks/use-passengers-fare";
import {
  contactDefaults,
  customerFromContact,
  draftFromTraveler,
  firstPassengerError,
  withContactIdentity,
} from "@/features/bookings/lib/passenger-form";
import {
  passengerEntryDefaults,
  passengersSchema,
  type PassengersFormValues,
} from "@/features/bookings/lib/passengers-schema";
import { prefetchSeatQuote } from "@/features/pricing/hooks/use-pricing";
import { formatXAF, hasDeparted } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { useBookingStore } from "@/store/booking";

export default function PassengersPage({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const { tripId } = use(params);
  const t = useTranslations("checkout");
  const locale = useLocale();
  const searchHref = useSearchResultsHref();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isCheckoutPending, startCheckoutTransition] = useTransition();

  const authUser = useAuthStore((s) => s.user);
  const {
    selectedTrip,
    selectedSeats,
    customer,
    passengersDraft,
    sameAsContact: storedSameAsContact,
    bookingNotes,
    setCustomer,
    setPassengersDraft,
  } = useBookingStore();

  const {
    hydrated,
    seatMap,
    seatsHref,
    holdExpiresAt,
    holdExpired,
    markHoldExpired,
  } = useBookingStep(tripId);
  const [sameAsContact, setSameAsContact] = useState(storedSameAsContact);
  /** Open accordion panel for the passenger currently being edited. */
  const [openPaxPanel, setOpenPaxPanel] = useState<string | undefined>();

  const ticketCategories = useMemo(
    () => sortTicketCategories(seatMap?.ticketCategories),
    [seatMap?.ticketCategories]
  );
  const defaultTicketCategoryId = ticketCategories[0]?.id ?? "";
  const draftBySeat = useMemo(
    () => new Map(passengersDraft.map((p) => [p.seatNumber, p])),
    [passengersDraft]
  );
  const defaults = contactDefaults(customer, authUser);
  const { contactFirstName, contactLastName, contactPhone, contactEmail } = defaults;

  const form = useForm<PassengersFormValues>({
    resolver: zodResolver(passengersSchema),
    defaultValues: {
      ...defaults,
      notes: bookingNotes || "",
      passengers: selectedSeats.map((seatNumber, idx) =>
        passengerEntryDefaults({
          seatNumber,
          draft: draftBySeat.get(seatNumber),
          leadContact: idx === 0 ? defaults : undefined,
          defaultTicketCategoryId,
        })
      ),
    },
  });

  const { control, handleSubmit, getValues, setValue, setFocus } = form;
  const { fields, replace } = useFieldArray({ control, name: "passengers" });

  const seatsKey = selectedSeats.join(",");
  useEffect(() => {
    const contact = getValues();
    const current = contact.passengers;
    if (
      current.length === selectedSeats.length &&
      current.every((p, i) => p.seatNumber === selectedSeats[i])
    ) {
      return;
    }
    replace(
      selectedSeats.map((seatNumber, idx) =>
        passengerEntryDefaults({
          seatNumber,
          draft: draftBySeat.get(seatNumber),
          leadContact: idx === 0 ? contact : undefined,
          current: current[idx],
          defaultTicketCategoryId,
        })
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seatsKey]);

  const copyContactOntoFirstPassenger = () => {
    const contact = getValues();
    const options = { shouldValidate: false };
    setValue("passengers.0.firstName", contact.contactFirstName, options);
    setValue("passengers.0.lastName", contact.contactLastName, options);
    setValue("passengers.0.phone", contact.contactPhone, options);
  };

  // Prefill contact from auth when empty
  useEffect(() => {
    if (!hydrated) return;
    const prefill = { contactFirstName, contactLastName, contactPhone, contactEmail };
    for (const [key, value] of Object.entries(prefill) as Array<
      [keyof typeof prefill, string]
    >) {
      if (value && !getValues(key)) setValue(key, value);
    }
  }, [hydrated, contactFirstName, contactLastName, contactPhone, contactEmail, getValues, setValue]);

  const watchedPassengers = useWatch({ control, name: "passengers" });

  useEffect(() => {
    if (!defaultTicketCategoryId) return;
    getValues("passengers").forEach((passenger, i) => {
      if (!passenger?.ticketCategoryId) {
        setValue(`passengers.${i}.ticketCategoryId`, defaultTicketCategoryId);
      }
    });
  }, [defaultTicketCategoryId, getValues, setValue, selectedSeats.length]);

  const { fare, quoteInput, categoryLabel } = usePassengersFare({
    tripId,
    seats: selectedSeats,
    passengers: watchedPassengers,
    ticketCategories,
  });
  const summaryTotalMinor = Math.max(0, fare.amountDueToBookMinor);
  const tripDeparted = Boolean(
    selectedTrip && hasDeparted(selectedTrip.departureAt)
  );

  const onSubmit = (data: PassengersFormValues) => {
    if (!selectedTrip || holdExpired || tripDeparted) {
      if (tripDeparted) toast.error(t("tripDeparted"));
      return;
    }

    if (sameAsContact && data.passengers.length > 0) {
      data.passengers[0] = withContactIdentity(data.passengers[0], data);
    }

    setCustomer({ ...customerFromContact(data, locale), nationality: "CM" });
    setPassengersDraft(
      data.passengers.map((p) => ({
        ...draftFromTraveler(p, p.seatNumber),
        ticketCategoryId: p.ticketCategoryId || defaultTicketCategoryId || undefined,
      })),
      { sameAsContact, notes: data.notes?.trim() || "" }
    );

    if (quoteInput) void prefetchSeatQuote(queryClient, quoteInput);
    startCheckoutTransition(() => {
      router.push(`/${locale}/booking/${tripId}/checkout`);
    });
  };

  const firstEditable = sameAsContact ? 1 : 0;
  if (hydrated && openPaxPanel === undefined && fields.length > firstEditable) {
    setOpenPaxPanel(`pax-${firstEditable}`);
  }

  const onInvalid = (formErrors: FieldErrors<PassengersFormValues>) => {
    const field = firstPassengerError(formErrors, "passengers", sameAsContact);
    if (!field) {
      toast.error(t("errorForm"));
      return;
    }
    const match = /^passengers\.(\d+)\./.exec(field);
    if (match) setOpenPaxPanel(`pax-${match[1]}`);
    requestAnimationFrame(() => setFocus(field));
  };

  const submitPassengers = handleSubmit(onSubmit, onInvalid);

  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (sameAsContact && getValues("passengers").length > 0) {
      copyContactOntoFirstPassenger();
    }
    // Copy lead phone into contact if contact phone empty
    const leadPhone = getValues("passengers.0.phone");
    if (!getValues("contactPhone")?.trim() && leadPhone?.trim()) {
      setValue("contactPhone", leadPhone);
    }
    void submitPassengers(event);
  };

  if (hydrated && selectedSeats.length === 0) {
    return <NoSeatsState seatsHref={seatsHref} />;
  }

  const submitProps = {
    type: "submit" as const,
    size: "lg" as const,
    loading: isCheckoutPending,
    "aria-busy": isCheckoutPending,
    disabled: holdExpired || tripDeparted,
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:pb-20 lg:px-8">
      <BookingBackLink href={seatsHref}>{t("backToSeats")}</BookingBackLink>

      <BookingStepper
        currentStep={3}
        tripId={tripId}
        canReachSeats
        canReachPassengers={selectedSeats.length > 0}
        searchHref={searchHref}
      />

      <div className="mb-4 mt-2">
        <h1 className="font-heading text-lg font-medium text-foreground sm:text-xl">
          {t("yourDetails")}
        </h1>
      </div>

      {fields.length > 1 ? (
        <BookingForToggle
          sameAsContact={sameAsContact}
          onChange={(next) => {
            setSameAsContact(next);
            if (next) copyContactOntoFirstPassenger();
          }}
        />
      ) : null}

      {tripDeparted && (
        <BookingAlert
          className="mb-6"
          message={t("tripDeparted")}
          actionLabel={t("findAnotherTrip")}
          onAction={() => router.push(searchHref)}
        />
      )}

      <HoldTimer
        holdExpiresAt={holdExpiresAt}
        onExpired={markHoldExpired}
        onReselect={() => router.push(seatsHref)}
      />

      <Form {...form}>
        <form
          onSubmit={onFormSubmit}
          className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12"
          noValidate
        >
          <div className="space-y-8">
            <ContactFields />
            <PassengerList
              fields={fields}
              passengers={watchedPassengers}
              sameAsContact={sameAsContact}
              categories={{
                categories: ticketCategories,
                defaultId: defaultTicketCategoryId,
                label: categoryLabel,
              }}
              openPanel={openPaxPanel}
              onOpenPanelChange={setOpenPaxPanel}
            />
          </div>

          <aside>
            {selectedTrip ? (
              <BookingTripSummary
                trip={selectedTrip}
                seats={selectedSeats}
                subtotalMinor={fare.subtotalMinor}
                serviceFeeMinor={fare.serviceFeeMinor}
                bookingFeeMinor={fare.bookingFeeMinor}
                totalMinor={summaryTotalMinor}
                appliedRules={fare.appliedRules}
                cta={
                  <Button
                    {...submitProps}
                    fullWidth
                    className="h-12 rounded-md bg-primary-500 text-base font-medium text-white hover:bg-primary-600"
                  >
                    {t("continueToPayment")}
                  </Button>
                }
              />
            ) : null}
          </aside>

          <MobileBookingBar
            label={t("seatCount", { count: selectedSeats.length })}
            amount={formatXAF(summaryTotalMinor, locale)}
          >
            <Button
              {...submitProps}
              className="h-12 rounded-md bg-primary-500 px-6 text-sm font-medium text-white hover:bg-primary-600"
            >
              {t("continueShort")}
            </Button>
          </MobileBookingBar>
        </form>
      </Form>
    </main>
  );
}
