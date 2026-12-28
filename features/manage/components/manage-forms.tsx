"use client";

import { useState, type FormEvent } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { useTranslations } from "next-intl";
import { MagnifyingGlass } from "@phosphor-icons/react";
import {
  VerifyCodeOtpInput,
  isCompleteVerifyCode,
} from "@/components/manage/VerifyCodeOtpInput";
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
import type {
  LookupValues,
  VerifyKind,
  VerifyValues,
} from "@/features/manage/lib/manage";
import { cn, normalizePhone } from "@/lib/utils";

export function ManageTabs<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "inline-flex w-full max-w-md rounded-full border border-border bg-muted p-1 sm:w-auto",
        className
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "min-h-10 flex-1 rounded-full px-4 text-sm font-medium transition-colors sm:flex-none sm:px-5",
            value === option.value
              ? "bg-foreground text-background shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function SearchButton({
  label,
  loading,
  disabled = false,
  align = "end",
}: {
  label: string;
  loading: boolean;
  disabled?: boolean;
  align?: "start" | "end";
}) {
  return (
    <div className={cn("flex", align === "start" ? "justify-start" : "justify-end")}>
      <Button
        type="submit"
        disabled={loading || disabled}
        loading={loading}
        className="min-h-[48px] w-full sm:w-auto"
      >
        <MagnifyingGlass size={18} weight="bold" />
        <span>{label}</span>
      </Button>
    </div>
  );
}

type SubmitHandler = (event?: FormEvent<HTMLFormElement>) => Promise<void>;

export function LookupForm({
  form,
  loading,
  onSubmit,
}: {
  form: UseFormReturn<LookupValues>;
  loading: boolean;
  onSubmit: SubmitHandler;
}) {
  const t = useTranslations("manage");
  const [useEmail, setUseEmail] = useState(() => form.getValues("contact").includes("@"));

  const switchContact = () => {
    setUseEmail((current) => !current);
    form.setValue("contact", "");
    form.clearErrors("contact");
  };

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="reference"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-medium">{t("codeLabel")}</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    placeholder={t("codePlaceholder")}
                    className="h-12 rounded-md uppercase"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="contact"
            render={({ field, fieldState }) => (
              <FormItem className="relative">
                <FormLabel className="font-medium">
                  {useEmail ? t("emailLabel") : t("phoneLabel")}
                </FormLabel>
                <button
                  type="button"
                  onClick={switchContact}
                  className="absolute top-1.5 right-0 text-xs leading-none font-medium text-primary-500 hover:underline"
                >
                  {useEmail ? t("usePhone") : t("useEmail")}
                </button>
                <FormControl>
                  {useEmail ? (
                    <Input
                      type="email"
                      autoComplete="email"
                      placeholder={t("contactPlaceholder")}
                      className="h-12 rounded-md"
                      {...field}
                    />
                  ) : (
                    <PhoneInput
                      ref={field.ref}
                      value={normalizePhone(field.value)}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      error={Boolean(fieldState.error)}
                    />
                  )}
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <SearchButton label={t("lookupCta")} loading={loading} />
      </form>
    </Form>
  );
}

export function VerifyForm({
  form,
  kind,
  loading,
  onKindChange,
  onSubmit,
}: {
  form: UseFormReturn<VerifyValues>;
  kind: VerifyKind;
  loading: boolean;
  onKindChange: (kind: VerifyKind) => void;
  onSubmit: SubmitHandler;
}) {
  const t = useTranslations("manage");
  const code = useWatch({ control: form.control, name: "code" });
  const isReservation = kind === "reservation";

  return (
    <div className="space-y-5">
      <ManageTabs
        label={t("verifyKindLabel")}
        value={kind}
        options={[
          { value: "reservation", label: t("verifyKindReservation") },
          { value: "booking", label: t("verifyKindBooking") },
        ]}
        onChange={onKindChange}
      />
      <Form {...form}>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormField
            control={form.control}
            name="code"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel className="font-medium">
                  {isReservation ? t("verifyReservationLabel") : t("verifyBookingLabel")}
                </FormLabel>
                <FormControl>
                  {isReservation ? (
                    <VerifyCodeOtpInput
                      kind={kind}
                      value={field.value}
                      disabled={loading}
                      error={Boolean(fieldState.error)}
                      onChange={field.onChange}
                      onComplete={() => {
                        void onSubmit();
                      }}
                    />
                  ) : (
                    <Input
                      {...field}
                      value={field.value}
                      disabled={loading}
                      autoCapitalize="characters"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder={t("verifyBookingPlaceholder")}
                      className="h-12 max-w-md font-mono uppercase"
                      onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                    />
                  )}
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <SearchButton
            label={t("verifyCta")}
            align="start"
            loading={loading}
            disabled={!isCompleteVerifyCode(kind, code ?? "")}
          />
        </form>
      </Form>
    </div>
  );
}
