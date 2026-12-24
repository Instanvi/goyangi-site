"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { redirect, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  useFieldArray,
  useForm,
  type FieldErrors,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  CaretDown,
  CheckCircle,
  User,
} from "@phosphor-icons/react";
import { useConnectionFare } from "@/features/itineraries/hooks/use-connection-fare";
import { BookingStepper } from "@/components/checkout/BookingStepper";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckoutPhoneField } from "@/components/checkout/CheckoutPhoneField";
import {
  GENDER_OPTIONS,
  ID_DOC_OPTIONS,
  LUGGAGE_COUNT_OPTIONS,
} from "@/features/bookings/constants";
import { useAuthStore } from "@/store/auth";
import { useBookingStore } from "@/store/booking";
import { useBookingStoreHydrated } from "@/lib/hooks/use-store-hydrated";
import {
  cn,
  formatXAF,
  isValidPhone,
  normalizePhone,
  realEmail,
} from "@/lib/utils";

const travelerSchema = z.object({
  firstName: z.string().min(2, "First name is required"),
  lastName: z.string().min(2, "Last name is required"),
  phone: z.string().refine(isValidPhone, "Enter a valid phone number"),
  gender: z.enum(["", "male", "female", "other"]).optional(),
  idDocType: z
    .enum(["", "national_id", "passport", "driver_license"])
    .optional(),
  idDocNumber: z.string().optional(),
  luggageCount: z.number().int().min(0).max(5),
});

const schema = z.object({
  contactFirstName: z.string().min(2, "First name is required"),
  contactLastName: z.string().min(2, "Last name is required"),
  contactPhone: z.string().refine(isValidPhone, "Enter a valid phone number"),
  contactEmail: z.string().email("Invalid email").optional().or(z.literal("")),
  travelers: z.array(travelerSchema).min(1),
});

type FormValues = z.infer<typeof schema>;

type FieldPath =
  | "contactFirstName"
  | "contactLastName"
  | "contactPhone"
  | "contactEmail"
  | `travelers.${number}.firstName`
  | `travelers.${number}.lastName`
  | `travelers.${number}.phone`;

function firstFormError(
  formErrors: FieldErrors<FormValues>,
  sameAsContact: boolean
): { message: string; name: FieldPath } | null {
  for (const key of [
    "contactFirstName",
    "contactLastName",
    "contactPhone",
    "contactEmail",
  ] as const) {
    const message = formErrors[key]?.message;
    if (typeof message === "string" && message) {
      return { message, name: key };
    }
  }

  const travelers = formErrors.travelers;
  if (!Array.isArray(travelers)) return null;

  for (let index = 0; index < travelers.length; index += 1) {
    const traveler = travelers[index];
    if (!traveler) continue;
    const hidden = index === 0 && sameAsContact;
    const checks: {
      key: "firstName" | "lastName" | "phone";
      name: FieldPath;
    }[] = [
      {
        key: "firstName",
        name: hidden ? "contactFirstName" : `travelers.${index}.firstName`,
      },
      {
        key: "lastName",
        name: hidden ? "contactLastName" : `travelers.${index}.lastName`,
      },
      {
        key: "phone",
        name: hidden ? "contactPhone" : `travelers.${index}.phone`,
      },
    ];
    for (const check of checks) {
      const message = traveler[check.key]?.message;
      if (typeof message === "string" && message) {
        return {
          message: hidden ? message : `Traveler ${index + 1}: ${message}`,
          name: check.name,
        };
      }
    }
  }

  return null;
}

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

  const hydrated = useBookingStoreHydrated();
  const [sameAsContact, setSameAsContact] = useState(storedSameAsContact);
  const [expandedOptional, setExpandedOptional] = useState<
    Record<number, boolean>
  >({});

  const pax = Math.max(1, passengerCount);
  const fare = useConnectionFare(
    selectedConnection,
    leg1Seats,
    leg2Seats,
    pax
  );

  const authNameParts = (authUser?.name ?? "").trim().split(" ");
  const defaultFirst = customer?.firstName || authNameParts[0] || "";
  const defaultLast =
    customer?.lastName || authNameParts.slice(1).join(" ") || "";
  const defaultPhone = customer?.phone || authUser?.phoneNumber || "";
  const defaultEmail = realEmail(customer?.email) || realEmail(authUser?.email);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      contactFirstName: defaultFirst,
      contactLastName: defaultLast,
      contactPhone: defaultPhone,
      contactEmail: defaultEmail,
      travelers: Array.from({ length: pax }, (_, idx) => {
        const draft = passengersDraft[idx];
        return {
          firstName: draft?.firstName ?? (idx === 0 ? defaultFirst : ""),
          lastName: draft?.lastName ?? (idx === 0 ? defaultLast : ""),
          phone: draft?.phone ?? (idx === 0 ? defaultPhone : ""),
          gender:
            (draft?.gender as "" | "male" | "female" | "other" | undefined) ??
            "",
          idDocType:
            (draft?.idDocType as
              | ""
              | "national_id"
              | "passport"
              | "driver_license"
              | undefined) ?? "",
          idDocNumber: draft?.idDocNumber ?? "",
          luggageCount: draft?.luggageCount ?? 0,
        };
      }),
    },
  });

  const { control, handleSubmit, getValues, setValue, setFocus } = form;
  const { fields } = useFieldArray({ control, name: "travelers" });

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

  if (leg1Seats.length < pax || leg2Seats.length < pax) {
    redirect(`/${locale}/booking/connection/seats`);
  }

  const [leg1, leg2] = selectedConnection.legs;

  const copyContactOntoFirstTraveler = () => {
    const contact = getValues();
    setValue("travelers.0.firstName", contact.contactFirstName, {
      shouldValidate: false,
    });
    setValue("travelers.0.lastName", contact.contactLastName, {
      shouldValidate: false,
    });
    setValue("travelers.0.phone", contact.contactPhone, {
      shouldValidate: false,
    });
  };

  const onSubmit = (data: FormValues) => {
    if (sameAsContact && data.travelers.length > 0) {
      data.travelers[0] = {
        ...data.travelers[0],
        firstName: data.contactFirstName,
        lastName: data.contactLastName,
        phone: data.contactPhone,
      };
    }

    const phone = normalizePhone(data.contactPhone);
    setCustomer({
      firstName: data.contactFirstName.trim(),
      lastName: data.contactLastName.trim(),
      phone,
      email: data.contactEmail?.trim() || undefined,
      preferredLanguage: (locale.startsWith("fr") ? "fr" : "en") as "en" | "fr",
    });

    // Person-centric draft: seats stay on leg1Seats[i] / leg2Seats[i]
    setPassengersDraft(
      data.travelers.map((traveler, idx) => ({
        seatNumber: leg1Seats[idx] ?? String(idx + 1),
        firstName: traveler.firstName.trim(),
        lastName: traveler.lastName.trim(),
        phone: normalizePhone(traveler.phone),
        gender: traveler.gender || undefined,
        idDocType: traveler.idDocType || undefined,
        idDocNumber: traveler.idDocNumber?.trim() || undefined,
        luggageCount: Number.isFinite(traveler.luggageCount)
          ? traveler.luggageCount
          : 0,
      })),
      { sameAsContact, notes: "" }
    );

    startCheckoutTransition(() => {
      router.push(`/${locale}/booking/connection/checkout`);
    });
  };

  const onInvalid = (formErrors: FieldErrors<FormValues>) => {
    const first = firstFormError(formErrors, sameAsContact);
    toast.error(first?.message ?? "Check the form and try again.");
    if (!first) return;
    setFocus(first.name);
  };

  const submitForm = handleSubmit(onSubmit, onInvalid);

  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (sameAsContact && getValues("travelers").length > 0) {
      copyContactOntoFirstTraveler();
    }
    const contactPhone = getValues("contactPhone");
    const leadPhone = getValues("travelers.0.phone");
    if (!contactPhone?.trim() && leadPhone?.trim()) {
      setValue("contactPhone", leadPhone);
    }
    void submitForm(event);
  };

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-6 sm:py-8">
      <div className="mb-4">
        <Link
          href={`/${locale}/booking/connection/seats`}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} weight="bold" />
          Back to seats
        </Link>
      </div>

      <BookingStepper
        currentStep={3}
        connection
        canReachSeats
        canReachPassengers
      />

      <h1 className="font-heading text-lg font-medium text-foreground sm:text-xl">
        {t("passengerTitle")}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {leg1?.origin} → {leg2?.destination} ·{" "}
        {formatXAF(fare.bookMinor, locale)} · {pax}{" "}
        {pax === 1 ? "passenger" : "passengers"}
      </p>
      {pax > 1 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Enter each traveler&apos;s details. Seat order matches the seats you
          picked on each leg.
        </p>
      ) : null}

      <Form {...form}>
        <form
          className="mt-6 space-y-8"
          onSubmit={onFormSubmit}
          noValidate
        >
          <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
            <div>
              <h2 className="text-sm font-medium text-foreground">
                Booking contact
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Tickets and SMS updates go here.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                control={control}
                name="contactFirstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>First name</FormLabel>
                    <FormControl>
                      <Input className="h-11" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="contactLastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Last name</FormLabel>
                    <FormControl>
                      <Input className="h-11" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={control}
              name="contactPhone"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel required>{t("phone")}</FormLabel>
                  <FormControl>
                    <CheckoutPhoneField
                      id="connectionContactPhone"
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
              control={control}
              name="contactEmail"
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
          </section>

          <section className="space-y-6">
            {fields.map((field, index) => {
              const isOptOpen = Boolean(expandedOptional[index]);
              const leg1Seat = leg1Seats[index] ?? "—";
              const leg2Seat = leg2Seats[index] ?? "—";
              return (
                <div
                  key={field.id}
                  className="space-y-4 rounded-2xl border border-border bg-card p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-500 text-xs font-medium text-white">
                        <User size={14} weight="bold" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        Traveler {index + 1}
                      </span>
                      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                        Leg 1 · {leg1Seat} · Leg 2 · {leg2Seat}
                      </span>
                    </div>

                    {index === 0 && (
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground">
                        <Checkbox
                          checked={sameAsContact}
                          onCheckedChange={(checked) => {
                            const next = checked === true;
                            setSameAsContact(next);
                            if (next) copyContactOntoFirstTraveler();
                          }}
                        />
                        <span>Same as booking contact</span>
                      </label>
                    )}
                  </div>

                  {index === 0 && sameAsContact ? (
                    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                      <CheckCircle size={15} weight="fill" />
                      <span className="font-medium">
                        Using booking contact details
                      </span>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-3">
                      <FormField
                        control={control}
                        name={`travelers.${index}.firstName`}
                        render={({ field: paxField }) => (
                          <FormItem>
                            <FormLabel required>First name</FormLabel>
                            <FormControl>
                              <Input className="h-11" {...paxField} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={control}
                        name={`travelers.${index}.lastName`}
                        render={({ field: paxField }) => (
                          <FormItem>
                            <FormLabel required>Last name</FormLabel>
                            <FormControl>
                              <Input className="h-11" {...paxField} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={control}
                        name={`travelers.${index}.phone`}
                        render={({ field: paxField, fieldState }) => (
                          <FormItem>
                            <FormLabel required>Phone</FormLabel>
                            <FormControl>
                              <CheckoutPhoneField
                                id={`connection-pax-phone-${index}`}
                                value={paxField.value}
                                onChange={paxField.onChange}
                                onBlur={paxField.onBlur}
                                error={Boolean(fieldState.error)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedOptional((prev) => ({
                        ...prev,
                        [index]: !prev[index],
                      }))
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
                  >
                    <span>
                      {isOptOpen
                        ? "Hide ID & luggage details"
                        : "+ Add ID document, gender & luggage (optional)"}
                    </span>
                    <CaretDown
                      size={13}
                      weight="bold"
                      className={cn(
                        "transition-transform",
                        isOptOpen && "rotate-180"
                      )}
                    />
                  </button>

                  {isOptOpen && (
                    <div className="grid grid-cols-1 gap-3 border-t border-dashed border-border pt-3 sm:grid-cols-2">
                      <FormField
                        control={control}
                        name={`travelers.${index}.idDocType`}
                        render={({ field: paxField }) => (
                          <FormItem>
                            <FormLabel className="text-xs">ID type</FormLabel>
                            <Select
                              value={paxField.value || "none"}
                              onValueChange={(v) =>
                                paxField.onChange(v === "none" ? "" : v)
                              }
                            >
                              <FormControl>
                                <SelectTrigger className="h-10 text-sm">
                                  <SelectValue placeholder="None" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {ID_DOC_OPTIONS.map((option) => (
                                  <SelectItem
                                    key={option.value}
                                    value={option.value}
                                  >
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={control}
                        name={`travelers.${index}.idDocNumber`}
                        render={({ field: paxField }) => (
                          <FormItem>
                            <FormLabel className="text-xs">ID number</FormLabel>
                            <FormControl>
                              <Input
                                type="text"
                                placeholder="e.g. CM-123456"
                                className="h-10 text-sm"
                                {...paxField}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={control}
                        name={`travelers.${index}.gender`}
                        render={({ field: paxField }) => (
                          <FormItem>
                            <FormLabel className="text-xs">Gender</FormLabel>
                            <Select
                              value={paxField.value || "unspecified"}
                              onValueChange={(v) =>
                                paxField.onChange(
                                  v === "unspecified" ? "" : v
                                )
                              }
                            >
                              <FormControl>
                                <SelectTrigger className="h-10 text-sm">
                                  <SelectValue placeholder="Unspecified" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {GENDER_OPTIONS.map((option) => (
                                  <SelectItem
                                    key={option.value}
                                    value={option.value}
                                  >
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={control}
                        name={`travelers.${index}.luggageCount`}
                        render={({ field: paxField }) => (
                          <FormItem>
                            <FormLabel className="text-xs">
                              Luggage bags
                            </FormLabel>
                            <Select
                              value={String(paxField.value ?? 0)}
                              onValueChange={(v) =>
                                paxField.onChange(Number(v))
                              }
                            >
                              <FormControl>
                                <SelectTrigger className="h-10 text-sm">
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {LUGGAGE_COUNT_OPTIONS.map((count) => (
                                  <SelectItem
                                    key={count}
                                    value={String(count)}
                                  >
                                    {count}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          <Button
            type="submit"
            className="w-full"
            loading={isCheckoutPending}
            aria-busy={isCheckoutPending}
          >
            Continue to payment
          </Button>
        </form>
      </Form>
    </main>
  );
}
