"use client";

import { useState } from "react";
import { Command } from "cmdk";
import { Drawer } from "vaul";
import { MapPin, Check, MagnifyingGlass } from "@phosphor-icons/react";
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
}

export function CityCombobox({
  label,
  placeholder,
  cities,
  value,
  excludeCityId,
  onChange,
  compact = false,
}: CityComboboxProps) {
  const [open, setOpen] = useState(false);
  const selectedCity = cities.find((c) => c.id === value);

  const handleSelect = (cityId: string) => {
    onChange(cityId);
    setOpen(false);
  };

  const listContent = (
    <Command className="flex flex-col overflow-hidden rounded-xl bg-popover text-popover-foreground">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
        <MagnifyingGlass size={18} className="shrink-0 text-muted-foreground" />
        <Command.Input
          placeholder={placeholder}
          className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>
      <Command.List className="max-h-72 overflow-y-auto p-1.5">
        <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
          No city found.
        </Command.Empty>
        {cities
          .filter((c) => c.id !== excludeCityId)
          .map((city) => {
            const isSelected = city.id === value;
            return (
              <Command.Item
                key={city.id}
                value={`${city.name} ${city.region} ${city.stations.join(" ")}`}
                onSelect={() => handleSelect(city.id)}
                className={cn(
                  "flex min-h-[48px] cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left transition-colors aria-selected:bg-primary-50 dark:aria-selected:bg-primary-950/60",
                  isSelected && "bg-primary-50/70 dark:bg-primary-950/40"
                )}
              >
                <div>
                  <div className="text-sm font-semibold text-foreground">
                    {city.name}
                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                      {city.region}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {city.stations.slice(0, 3).join(" · ")}
                  </div>
                </div>
                {isSelected && (
                  <Check
                    size={18}
                    weight="bold"
                    className="shrink-0 text-primary-600 dark:text-primary-400"
                  />
                )}
              </Command.Item>
            );
          })}
      </Command.List>
    </Command>
  );

  return (
    <div className="relative w-full">
      {/* Desktop Popover Trigger */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={label}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl border border-border bg-background text-left transition-colors hover:border-primary-400 focus-visible:border-primary-500",
          compact ? "min-h-[48px] px-3 py-2" : "min-h-[58px] px-3.5 py-2.5"
        )}
      >
        <MapPin
          size={20}
          weight={selectedCity ? "duotone" : "regular"}
          className="shrink-0 text-primary-500"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </div>
          <div className="truncate text-sm font-semibold text-foreground sm:text-base">
            {selectedCity ? selectedCity.name : placeholder}
          </div>
        </div>
      </button>

      {/* Desktop Dropdown */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-40 hidden md:block"
            onClick={() => setOpen(false)}
          />
          <div className="absolute left-0 top-full z-50 mt-2 hidden w-80 rounded-2xl border border-border bg-popover shadow-xl md:block">
            {listContent}
          </div>
        </>
      )}

      {/* Mobile Vaul Bottom Sheet */}
      <div className="md:hidden">
        <Drawer.Root open={open} onOpenChange={setOpen}>
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
            <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-2xl bg-popover p-4 shadow-2xl">
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-neutral-300 dark:bg-neutral-700" />
              <Drawer.Title className="mb-3 font-heading text-base font-bold text-foreground">
                {label}
              </Drawer.Title>
              {listContent}
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      </div>
    </div>
  );
}
