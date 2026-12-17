"use client";

import { useMemo, useState } from "react";
import { Drawer } from "vaul";
import { MapPin, Check } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useIsDesktop } from "@/lib/hooks/use-media-query";
import type { City } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CityComboboxProps {
  label: string;
  placeholder: string;
  cities: City[];
  value: string;
  excludeCityId?: string;
  onChange: (cityId: string) => void;
  compact?: boolean;
  /** Controlled open state (optional). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function foldText(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function CityCombobox({
  label,
  placeholder,
  cities,
  value,
  excludeCityId,
  onChange,
  compact = false,
  open: openProp,
  onOpenChange,
}: CityComboboxProps) {
  const isDesktop = useIsDesktop();
  const prefersReducedMotion = useReducedMotion();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = openProp ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;
  const selectedCity = cities.find((c) => c.id === value);

  const options = useMemo(
    () =>
      cities
        .filter((c) => c.id !== excludeCityId)
        .slice()
        .sort((a, b) =>
          a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
        ),
    [cities, excludeCityId]
  );

  const handleSelect = (cityId: string) => {
    onChange(cityId);
    setOpen(false);
  };

  const listContent = (
    <Command
      filter={(itemValue, search) => {
        if (!search) return 1;
        return foldText(itemValue).includes(foldText(search)) ? 1 : 0;
      }}
    >
      <CommandInput placeholder={placeholder} />
      <CommandList>
        <CommandEmpty>
          {cities.length === 0
            ? "Town directory unavailable. Check that Core is running and seeded."
            : "No towns match your search."}
        </CommandEmpty>
        <CommandGroup>
          {options.map((city, index) => {
            const isSelected = city.id === value;
            return (
              <CommandItem
                key={city.id}
                value={city.name}
                onSelect={() => handleSelect(city.id)}
                className={cn(
                  "min-h-[40px] justify-between transition-all duration-200",
                  isSelected &&
                    "scale-[1.01] bg-primary-50 shadow-sm ring-1 ring-primary-200/80 dark:bg-primary-950/40 dark:ring-primary-800/60"
                )}
              >
                <motion.span
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, x: -4 }
                  }
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.16,
                    delay: prefersReducedMotion
                      ? 0
                      : Math.min(index * 0.018, 0.2),
                  }}
                  className="truncate text-[15px] font-normal text-foreground"
                >
                  {city.name}
                </motion.span>
                {isSelected && (
                  <motion.span
                    initial={
                      prefersReducedMotion ? false : { scale: 0.6, opacity: 0 }
                    }
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.15 }}
                  >
                    <Check
                      size={16}
                      weight="bold"
                      className="shrink-0 text-foreground"
                    />
                  </motion.span>
                )}
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
    </Command>
  );

  const trigger = (
    <button
      type="button"
      aria-label={label}
      aria-expanded={open}
      onClick={() => {
        if (!isDesktop) setOpen(true);
      }}
      className={cn(
        "flex h-[52px] w-full items-center gap-2.5 rounded-md border border-border bg-background px-3 py-2 text-left outline-none transition-all duration-200 hover:bg-muted/40 focus-visible:border-primary-500 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/25 md:h-12",
        open &&
          "border-primary-500 shadow-sm ring-2 ring-inset ring-primary-500/25",
        compact && "h-11 md:h-11"
      )}
    >
      <MapPin
        size={18}
        weight={selectedCity ? "duotone" : "regular"}
        className="shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-600 dark:text-neutral-300">
          {label}
        </div>
        <div className="truncate text-sm font-normal leading-tight text-foreground">
          {selectedCity ? selectedCity.name : placeholder}
        </div>
      </div>
    </button>
  );

  if (isDesktop) {
    return (
      <div className="relative w-full">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
          <PopoverContent className="w-80 p-0 shadow-lg" align="start">
            {listContent}
          </PopoverContent>
        </Popover>
      </div>
    );
  }

  return (
    <div className="relative w-full">
      <Drawer.Root open={open} onOpenChange={setOpen}>
        {trigger}
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
          <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 flex max-h-[82dvh] flex-col rounded-t-xl bg-popover p-4 shadow-2xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" />
            <Drawer.Title className="mb-3 font-heading text-sm font-medium text-foreground">
              {label}
            </Drawer.Title>
            {listContent}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}
