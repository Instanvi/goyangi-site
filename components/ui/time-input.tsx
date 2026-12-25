"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { Clock } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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

const HOURS = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, "0")
);
const MINUTES = Array.from({ length: 12 }, (_, i) =>
  String(i * 5).padStart(2, "0")
);

function parseParts(value: string): { hour: string; minute: string } {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return { hour: "00", minute: "00" };
  return { hour: match[1]!, minute: match[2]! };
}

function snapMinute(minute: string): string {
  const n = Number(minute);
  if (!Number.isFinite(n)) return "00";
  const snapped = Math.round(n / 5) * 5;
  return String(snapped === 60 ? 55 : snapped).padStart(2, "0");
}

/** Format HH:mm for display using the active locale (always 24h for CM). */
function formatDisplay(value: string, locale: string): string {
  if (!/^\d{2}:\d{2}$/.test(value)) return value;
  const [h, m] = value.split(":").map(Number);
  const d = new Date();
  d.setHours(h!, m!, 0, 0);
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-CM" : "en-CM", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Douala",
  }).format(d);
}

/**
 * shadcn Popover time field — 24h Africa/Douala wall clock (no AM/PM).
 * Value is always `HH:mm`.
 */
export function TimeInput({
  value,
  onChange,
  label,
  placeholder = "-- : --",
  disabled,
  className,
  id,
}: TimeInputProps) {
  const locale = useLocale();
  const [open, setOpen] = React.useState(false);
  const parts = parseParts(value || "00:00");
  const [draftHour, setDraftHour] = React.useState(parts.hour);
  const [draftMinute, setDraftMinute] = React.useState(
    snapMinute(parts.minute)
  );

  const [syncedFrom, setSyncedFrom] = React.useState({ open, value });

  if (syncedFrom.open !== open || syncedFrom.value !== value) {
    setSyncedFrom({ open, value });
    if (open) {
      const next = parseParts(value || "00:00");
      setDraftHour(next.hour);
      setDraftMinute(snapMinute(next.minute));
    }
  }

  const commit = (hour: string, minute: string) => {
    onChange(`${hour}:${minute}`);
  };

  const display = value ? formatDisplay(value, locale) : placeholder;

  return (
    <div className={cn("flex min-w-0 flex-1 flex-col gap-1", className)}>
      {label ? (
        <span className="text-[11px] font-medium tracking-wide text-muted-foreground">
          {label}
        </span>
      ) : null}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-label={label}
            className={cn(
              "h-9 w-full justify-start gap-2 rounded-[5px] border px-2.5 text-xs font-medium tabular-nums",
              value
                ? "border-primary-500"
                : "border-border text-muted-foreground"
            )}
          >
            <Clock size={14} weight="bold" className="shrink-0 text-muted-foreground" />
            <span className="truncate">{display}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-auto p-2 shadow-lg"
          sideOffset={6}
        >
          <div className="flex gap-2">
            <TimeColumn
              ariaLabel="Hour"
              values={HOURS}
              selected={draftHour}
              onSelect={(hour) => {
                setDraftHour(hour);
                commit(hour, draftMinute);
              }}
            />
            <TimeColumn
              ariaLabel="Minute"
              values={MINUTES}
              selected={snapMinute(draftMinute)}
              onSelect={(minute) => {
                setDraftMinute(minute);
                commit(draftHour, minute);
              }}
            />
          </div>
          <div className="mt-2 flex gap-2 border-t border-border pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 flex-1 text-xs"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              Clear
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 flex-1 rounded-[5px] text-xs"
              onClick={() => setOpen(false)}
            >
              Done
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function TimeColumn({
  values,
  selected,
  onSelect,
  ariaLabel,
}: {
  values: string[];
  selected: string;
  onSelect: (value: string) => void;
  ariaLabel: string;
}) {
  const listRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const root = listRef.current;
    if (!root) return;
    const active = root.querySelector<HTMLElement>("[data-selected=true]");
    active?.scrollIntoView({ block: "center" });
  }, [selected]);

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label={ariaLabel}
      className="no-scrollbar h-40 w-14 overflow-y-auto rounded-md border border-border bg-muted/30 p-1"
    >
      {values.map((item) => {
        const isSelected = item === selected;
        return (
          <button
            key={item}
            type="button"
            role="option"
            aria-selected={isSelected}
            data-selected={isSelected}
            onClick={() => onSelect(item)}
            className={cn(
              "flex h-8 w-full items-center justify-center rounded-[5px] text-xs font-medium tabular-nums transition-colors",
              isSelected
                ? "bg-primary-500 text-white shadow-xs"
                : "text-foreground hover:bg-muted"
            )}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}
