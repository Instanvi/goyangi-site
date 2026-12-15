"use client";

import { Clock } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export interface TimeInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}

/** Compact HH:mm time field for filters (native picker on mobile). */
export function TimeInput({
  value,
  onChange,
  label,
  disabled,
  className,
  id,
}: TimeInputProps) {
  return (
    <label className={cn("flex min-w-0 flex-1 flex-col gap-1", className)}>
      {label ? (
        <span className="text-[11px] font-medium text-muted-foreground">
          {label}
        </span>
      ) : null}
      <span className="relative flex items-center">
        <Clock
          size={14}
          weight="bold"
          className="pointer-events-none absolute left-2.5 text-muted-foreground"
          aria-hidden
        />
        <input
          id={id}
          type="time"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "h-9 w-full rounded-lg border border-border bg-background pl-8 pr-2 text-xs font-semibold tabular-nums text-foreground outline-none transition-colors",
            "hover:border-primary-300 focus-visible:border-primary-500 focus-visible:ring-2 focus-visible:ring-primary-500/20",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "[color-scheme:light] dark:[color-scheme:dark]"
          )}
        />
      </span>
    </label>
  );
}
