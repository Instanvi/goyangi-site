"use client";

import { useFormContext } from "react-hook-form";
import { useTranslations } from "next-intl";
import { CheckoutPhoneField } from "@/components/checkout/CheckoutPhoneField";
import {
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
import type { PassengersFormValues } from "@/features/bookings/lib/passengers-schema";
import type { TripTicketCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

type TextPath =
  | "contactFirstName"
  | "contactLastName"
  | "contactEmail"
  | `passengers.${number}.firstName`
  | `passengers.${number}.lastName`;

type PhonePath = "contactPhone" | `passengers.${number}.phone`;

function TextField({
  name,
  label,
  autoComplete,
  email = false,
}: {
  name: TextPath;
  label: string;
  autoComplete?: string;
  email?: boolean;
}) {
  const { control } = useFormContext<PassengersFormValues>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={email ? "sm:col-span-2" : undefined}>
          <FormLabel required={!email} className="font-medium">
            {label}
          </FormLabel>
          <FormControl>
            <Input
              type={email ? "email" : "text"}
              inputMode={email ? "email" : undefined}
              autoComplete={autoComplete}
              className="h-12 rounded-md text-base"
              {...field}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function PhoneField({ name, id }: { name: PhonePath; id: string }) {
  const t = useTranslations("checkout");
  const { control } = useFormContext<PassengersFormValues>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem className="sm:col-span-2">
          <FormLabel required className="font-medium">
            {t("phone")}
          </FormLabel>
          <FormControl>
            <CheckoutPhoneField
              id={id}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={Boolean(fieldState.error)}
              className="h-12"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function ContactFields() {
  const t = useTranslations("checkout");
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          name="contactFirstName"
          label={t("firstName")}
          autoComplete="given-name"
        />
        <TextField
          name="contactLastName"
          label={t("lastName")}
          autoComplete="family-name"
        />
        <PhoneField name="contactPhone" id="contactPhone" />
        <TextField
          name="contactEmail"
          label={t("email")}
          autoComplete="email"
          email
        />
      </div>
    </section>
  );
}

export function PassengerIdentityFields({ index }: { index: number }) {
  const t = useTranslations("checkout");
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <TextField name={`passengers.${index}.firstName`} label={t("firstName")} />
      <TextField name={`passengers.${index}.lastName`} label={t("lastName")} />
      <PhoneField name={`passengers.${index}.phone`} id={`pax-phone-${index}`} />
    </div>
  );
}

export interface TicketCategoryOptions {
  categories: TripTicketCategory[];
  defaultId: string;
  label: (category: TripTicketCategory) => string;
}

export function TicketCategoryField({
  index,
  options,
}: {
  index: number;
  options: TicketCategoryOptions;
}) {
  const t = useTranslations("checkout");
  const { control } = useFormContext<PassengersFormValues>();
  return (
    <FormField
      control={control}
      name={`passengers.${index}.ticketCategoryId`}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{t("ticketType")}</FormLabel>
          <Select
            value={field.value || options.defaultId}
            onValueChange={field.onChange}
          >
            <FormControl>
              <SelectTrigger className="h-11 rounded-md text-sm">
                <SelectValue placeholder={t("selectPlaceholder")} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {options.label(category)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function BookingForToggle({
  sameAsContact,
  onChange,
}: {
  sameAsContact: boolean;
  onChange: (sameAsContact: boolean) => void;
}) {
  const t = useTranslations("checkout");
  const options = [
    { value: true, label: t("forMyself"), hint: t("forMyselfHint") },
    { value: false, label: t("forOthers"), hint: t("forOthersHint") },
  ];

  return (
    <div className="mb-6 grid grid-cols-2 gap-2">
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-md border px-3 py-3 text-left text-sm transition-colors",
            sameAsContact === option.value
              ? "border-primary-600 bg-primary-50/70 font-medium text-foreground dark:bg-primary-950/40"
              : "border-border text-muted-foreground hover:border-primary-300 hover:text-foreground"
          )}
        >
          {option.label}
          <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
            {option.hint}
          </span>
        </button>
      ))}
    </div>
  );
}
