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
  /** Marks these days with a dot. */
  isMarked?: (date: Date) => boolean;
  /** Dims these days; they stay selectable. */
  isDimmed?: (date: Date) => boolean;
  /** Explains the dot under the calendar. */
  markedLabel?: string;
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
  isMarked,
  isDimmed,
  markedLabel,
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
      modifiers={{
        ...(isMarked ? { marked: isMarked } : {}),
        ...(isDimmed ? { dimmed: isDimmed } : {}),
      }}
      modifiersClassNames={{
        marked:
          "font-medium after:pointer-events-none after:absolute after:bottom-0.5 after:left-1/2 after:z-10 after:size-1.5 after:-translate-x-1/2 after:rounded-full after:bg-emerald-600 data-[selected=true]:after:bg-white",
        dimmed:
          "text-muted-foreground opacity-60 data-[selected=true]:opacity-100",
      }}
      className={cn("font-date text-[13px]", isMarked && "[--cell-size:2.5rem]")}
      footer={
        isMarked && markedLabel ? (
          <p className="mt-3 flex items-center gap-2 border-t border-border pt-3 text-sm text-foreground">
            <span
              className="size-2 rounded-full bg-emerald-600"
              aria-hidden="true"
            />
            {markedLabel}
          </p>
        ) : undefined
      }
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
        "flex h-[52px] w-full items-center gap-2.5 rounded-md border bg-background px-3 py-2 text-left outline-none transition-colors hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-50 md:h-12",
        open
          ? "border-primary-500 ring-2 ring-inset ring-primary-500/25"
          : "border-border",
        compact && "h-11 md:h-11",
        !value && "text-neutral-500",
        triggerClassName
      )}
    >
      <CalendarBlank
        size={18}
        weight="duotone"
        className="shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        {label ? (
          <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-300">
            {label}
          </div>
        ) : null}
        <div
          className={cn(
            "truncate font-date text-[13px] font-normal leading-tight",
            value ? "tabular-nums text-foreground" : "text-neutral-500"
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
          <PopoverContent className="w-auto p-0 shadow-lg" align={align}>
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
            <Drawer.Title className="mb-2 text-center font-heading text-sm font-medium text-foreground">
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
