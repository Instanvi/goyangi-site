"use client";

import * as React from "react";
import { PhoneInput } from "@/components/ui/phone-input";

interface CheckoutPhoneFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: boolean;
  helperText?: string;
  className?: string;
  onValueChange?: () => void;
}

/** Phone input for checkout forms — use inside FormField/FormControl. */
export const CheckoutPhoneField = React.forwardRef<
  HTMLDivElement,
  CheckoutPhoneFieldProps
>(function CheckoutPhoneField(
  {
    id,
    value,
    onChange,
    onBlur,
    error,
    helperText,
    className,
    onValueChange,
  },
  ref
) {
  return (
    <PhoneInput
      ref={ref}
      id={id}
      value={value}
      onChange={(val) => {
        onChange(val);
        onValueChange?.();
      }}
      onBlur={onBlur}
      error={error}
      helperText={helperText}
      className={className}
    />
  );
});

CheckoutPhoneField.displayName = "CheckoutPhoneField";
