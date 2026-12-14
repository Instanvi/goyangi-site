"use client";

import * as React from "react";
import { format } from "date-fns";
import { CalendarBlank } from "@phosphor-icons/react";
import { Drawer } from "vaul";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useIsDesktop } from "@/lib/hooks/use-media-query";
import { cn } from "@/lib/utils";

export interface DatePickerProps {
  value?: Date;
  onChange: (date: Date | undefined) => void;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  /** Disable days before this date (inclusive start of day). */
  fromDate?: Date;
  /** Disable days after this date. */
  toDate?: Date;
  className?: string;
  triggerClassName?: string;
  align?: "start" | "center" | "end";
  id?: string;
  /** Controlled open state (optional). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Compact trigger for search bar. */
  compact?: boolean;
  formatValue?: (date: Date) => string;
}

/**
 * shadcn DatePicker: Popover + Calendar on desktop, Drawer + Calendar on mobile.
 */
export function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  label,
  disabled,
  fromDate,
  toDate,
  className,
  triggerClassName,
  align = "start",
  id,
  open: openProp,
  onOpenChange,
  compact = false,
  formatValue,
}: DatePickerProps) {
  const isDesktop = useIsDesktop();
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const open = openProp ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;

  const display = value
    ? formatValue
      ? formatValue(value)
      : format(value, "PPP")
    : placeholder;

  const disabledMatchers = [
    ...(fromDate ? [{ before: fromDate }] : []),
    ...(toDate ? [{ after: toDate }] : []),
  ];

  const calendar = (
    <Calendar
      mode="single"
      selected={value}
      onSelect={(day) => {
        onChange(day);
        if (day) setOpen(false);
      }}
      disabled={disabledMatchers.length > 0 ? disabledMatchers : undefined}
      autoFocus
    />
  );

  const trigger = (
    <button
      id={id}
      type="button"
      disabled={disabled}
      aria-expanded={open}
      onClick={() => {
        if (!isDesktop) setOpen(true);
      }}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-lg border bg-background text-left transition-colors hover:border-primary-400 disabled:cursor-not-allowed disabled:opacity-50",
        open
          ? "border-primary-500 ring-2 ring-primary-500/15"
          : "border-border",
        compact
          ? "min-h-[44px] px-3 py-1.5"
          : "min-h-[52px] px-3 py-2 md:min-h-[48px]",
        !value && "text-primary-900/50 dark:text-primary-100/50",
        triggerClassName
      )}
    >
      <CalendarBlank
        size={18}
        weight="duotone"
        className="shrink-0 text-primary-500"
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        {label ? (
          <div className="text-[10px] font-semibold uppercase tracking-wider text-primary-900/55 dark:text-primary-100/55">
            {label}
          </div>
        ) : null}
        <div
          className={cn(
            "truncate text-sm font-semibold",
            value
              ? "tabular-nums text-foreground"
              : "text-primary-900/50 dark:text-primary-100/50"
          )}
        >
          {display}
        </div>
      </div>
    </button>
  );

  if (isDesktop) {
    return (
      <div className={cn("w-full", className)}>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
          <PopoverContent className="w-auto p-0" align={align}>
            {calendar}
          </PopoverContent>
        </Popover>
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)}>
      <Drawer.Root open={open} onOpenChange={setOpen}>
        {trigger}
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
          <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 rounded-t-xl bg-popover p-4 shadow-2xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" />
            <Drawer.Title className="mb-2 text-center font-heading text-sm font-bold text-foreground">
              {label || placeholder}
            </Drawer.Title>
            <div className="flex justify-center">{calendar}</div>
            <Button
              type="button"
              variant="secondary"
              className="mt-3 w-full"
              onClick={() => setOpen(false)}
            >
              Done
            </Button>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}
