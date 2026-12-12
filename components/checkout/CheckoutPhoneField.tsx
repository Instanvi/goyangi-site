"use client";

import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { PhoneInput } from "@/components/ui/phone-input";

interface CheckoutPhoneFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  id: string;
  error?: boolean;
  helperText?: string;
  className?: string;
  onValueChange?: () => void;
}

/** Isolates the phone Controller so a digit does not re-render the checkout page. */
export function CheckoutPhoneField<T extends FieldValues>({
  control,
  name,
  id,
  error,
  helperText,
  className,
  onValueChange,
}: CheckoutPhoneFieldProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <PhoneInput
          id={id}
          value={typeof field.value === "string" ? field.value : ""}
          onChange={(val) => {
            field.onChange(val);
            onValueChange?.();
          }}
          onBlur={field.onBlur}
          error={error}
          helperText={helperText}
          className={className}
        />
      )}
    />
  );
}
