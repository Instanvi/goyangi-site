"use client";

import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { useTranslations } from "next-intl";
import { CaretDown, CheckCircle, User } from "@phosphor-icons/react";
import { z } from "zod";
import { CheckoutPhoneField } from "@/components/checkout/CheckoutPhoneField";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  GENDER_OPTIONS,
  ID_DOC_OPTIONS,
  LUGGAGE_COUNT_OPTIONS,
} from "@/features/bookings/constants";
import {
  contactSchema,
  travelerSchema,
} from "@/features/bookings/lib/passenger-form";
import { cn } from "@/lib/utils";

const connectionTravelerSchema = travelerSchema.extend({
  ticketCategoryIdLeg1: z.string().optional(),
  ticketCategoryIdLeg2: z.string().optional(),
});

export const connectionPassengersSchema = contactSchema.extend({
  travelers: z.array(connectionTravelerSchema).min(1),
});

export type ConnectionPassengersValues = z.infer<typeof connectionPassengersSchema>;

type TextPath =
  | "contactFirstName"
  | "contactLastName"
  | "contactEmail"
  | `travelers.${number}.firstName`
  | `travelers.${number}.lastName`;

function TextField({
  name,
  label,
  email = false,
}: {
  name: TextPath;
  label: string;
  email?: boolean;
}) {
  const { control } = useFormContext<ConnectionPassengersValues>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel required={!email}>{label}</FormLabel>
          <FormControl>
            <Input type={email ? "email" : undefined} className="h-11" {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function PhoneField({
  name,
  id,
}: {
  name: "contactPhone" | `travelers.${number}.phone`;
  id: string;
}) {
  const t = useTranslations("checkout");
  const { control } = useFormContext<ConnectionPassengersValues>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem>
          <FormLabel required>{t("phone")}</FormLabel>
          <FormControl>
            <CheckoutPhoneField
              id={id}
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
  );
}

export function ConnectionContactFields() {
  const t = useTranslations("checkout");
  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <div>
        <h2 className="text-sm font-medium text-foreground">{t("bookingContact")}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{t("bookingContactHint")}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField name="contactFirstName" label={t("firstName")} />
        <TextField name="contactLastName" label={t("lastName")} />
      </div>
      <PhoneField name="contactPhone" id="connectionContactPhone" />
      <TextField name="contactEmail" label={t("email")} email />
    </section>
  );
}

function OptionalSelect({
  label,
  value,
  placeholder,
  options,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  options: Array<{ value: string; label: string | number }>;
  onChange: (value: string) => void;
}) {
  return (
    <FormItem>
      <FormLabel className="text-xs">{label}</FormLabel>
      <Select value={value} onValueChange={onChange}>
        <FormControl>
          <SelectTrigger className="h-10 text-sm">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
        </FormControl>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FormMessage />
    </FormItem>
  );
}

function OptionalDetails({ index }: { index: number }) {
  const t = useTranslations("checkout");
  const { control } = useFormContext<ConnectionPassengersValues>();

  return (
    <div className="grid grid-cols-1 gap-3 border-t border-dashed border-border pt-3 sm:grid-cols-2">
      <FormField
        control={control}
        name={`travelers.${index}.idDocType`}
        render={({ field }) => (
          <OptionalSelect
            label={t("idType")}
            value={field.value || "none"}
            placeholder={t("none")}
            options={ID_DOC_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))}
            onChange={(v) => field.onChange(v === "none" ? "" : v)}
          />
        )}
      />
      <FormField
        control={control}
        name={`travelers.${index}.idDocNumber`}
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-xs">{t("idNumberShort")}</FormLabel>
            <FormControl>
              <Input type="text" placeholder="CM-123456" className="h-10 text-sm" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name={`travelers.${index}.gender`}
        render={({ field }) => (
          <OptionalSelect
            label={t("gender")}
            value={field.value || "unspecified"}
            placeholder={t("unspecified")}
            options={GENDER_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))}
            onChange={(v) => field.onChange(v === "unspecified" ? "" : v)}
          />
        )}
      />
      <FormField
        control={control}
        name={`travelers.${index}.luggageCount`}
        render={({ field }) => (
          <OptionalSelect
            label={t("luggageBags")}
            value={String(field.value ?? 0)}
            options={LUGGAGE_COUNT_OPTIONS.map((count) => ({
              value: String(count),
              label: count,
            }))}
            onChange={(v) => field.onChange(Number(v))}
          />
        )}
      />
    </div>
  );
}

function TicketTypeSelect({
  name,
  label,
  categories,
  categoryLabel,
}: {
  name: `travelers.${number}.ticketCategoryIdLeg1` | `travelers.${number}.ticketCategoryIdLeg2`;
  label: string;
  categories: Array<{ id: string; name: string }>;
  categoryLabel: (category: { id: string; name: string }) => string;
}) {
  const { control } = useFormContext<ConnectionPassengersValues>();
  if (categories.length === 0) return null;
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select
            value={field.value || categories[0]?.id || ""}
            onValueChange={field.onChange}
          >
            <FormControl>
              <SelectTrigger className="h-11 rounded-md text-sm">
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {categoryLabel(category)}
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

export function ConnectionTravelerCard({
  index,
  leg1Seat,
  leg2Seat,
  leg1Route,
  leg2Route,
  leg1Categories,
  leg2Categories,
  sameAsContact,
  onSameAsContactChange,
}: {
  index: number;
  leg1Seat: string;
  leg2Seat: string;
  leg1Route: string;
  leg2Route: string;
  leg1Categories: Array<{ id: string; name: string }>;
  leg2Categories: Array<{ id: string; name: string }>;
  sameAsContact: boolean;
  onSameAsContactChange: (next: boolean) => void;
}) {
  const t = useTranslations("checkout");
  const [showOptional, setShowOptional] = useState(false);

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-500 text-xs font-medium text-white">
            <User size={14} weight="bold" aria-hidden="true" />
          </span>
          <span className="text-sm font-medium text-foreground">
            {t("passengerNumber", { number: index + 1 })}
          </span>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
            {t("legSeats", { first: leg1Seat, second: leg2Seat })}
          </span>
        </div>

        {index === 0 && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground">
            <Checkbox
              checked={sameAsContact}
              onCheckedChange={(checked) => onSameAsContactChange(checked === true)}
            />
            <span>{t("sameAsContact")}</span>
          </label>
        )}
      </div>

      {index === 0 && sameAsContact ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle size={15} weight="fill" />
          <span className="font-medium">{t("usingContact")}</span>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          <TextField name={`travelers.${index}.firstName`} label={t("firstName")} />
          <TextField name={`travelers.${index}.lastName`} label={t("lastName")} />
          <PhoneField name={`travelers.${index}.phone`} id={`connection-pax-phone-${index}`} />
        </div>
      )}

      {leg1Categories.length > 0 || leg2Categories.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <TicketTypeSelect
            name={`travelers.${index}.ticketCategoryIdLeg1`}
            label={t("ticketTypeLeg", { route: leg1Route })}
            categories={leg1Categories}
            categoryLabel={(category) => category.name}
          />
          <TicketTypeSelect
            name={`travelers.${index}.ticketCategoryIdLeg2`}
            label={t("ticketTypeLeg", { route: leg2Route })}
            categories={leg2Categories}
            categoryLabel={(category) => category.name}
          />
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setShowOptional((open) => !open)}
        className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
      >
        <span>{showOptional ? t("optionalHide") : t("optionalShow")}</span>
        <CaretDown
          size={13}
          weight="bold"
          className={cn("transition-transform", showOptional && "rotate-180")}
        />
      </button>

      {showOptional && <OptionalDetails index={index} />}
    </div>
  );
}
