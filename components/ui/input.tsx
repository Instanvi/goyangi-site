import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  helperText?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, helperText, ...props }, ref) => {
    const input = (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-xl border border-input-border bg-background px-3.5 py-2 text-base text-foreground transition-colors",
          "file:border-0 file:bg-transparent file:text-sm file:font-medium",
          "placeholder:text-muted-foreground/70",
          "focus-visible:outline-none focus-visible:border-primary-500 focus-visible:ring-2 focus-visible:ring-primary-500/25",
          "disabled:cursor-not-allowed disabled:opacity-50",
          error &&
            "border-error-500 focus-visible:border-error-500 focus-visible:ring-error-500/25",
          className
        )}
        ref={ref}
        {...props}
      />
    );

    if (!helperText) return input;

    return (
      <div className="w-full">
        {input}
        <p
          className={cn(
            "mt-1.5 text-xs",
            error ? "text-error-600" : "text-muted-foreground"
          )}
        >
          {helperText}
        </p>
      </div>
    );
  }
);
Input.displayName = "Input";

export { Input };
