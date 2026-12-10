"use client";

import { useEffect, useState } from "react";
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
  const [isDesktop, setIsDesktop] = useState(false);
  const selectedCity = cities.find((c) => c.id === value);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const handleSelect = (cityId: string) => {
    onChange(cityId);
    setOpen(false);
  };

  const listContent = (
    <Command className="flex flex-col overflow-hidden rounded-lg bg-popover text-popover-foreground">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <MagnifyingGlass size={16} className="shrink-0 text-muted-foreground" />
        <Command.Input
          placeholder={placeholder}
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      <Command.List className="max-h-64 overflow-y-auto p-1">
        <Command.Empty className="py-5 text-center text-xs text-muted-foreground">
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
                  "flex min-h-[42px] cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-left transition-colors aria-selected:bg-primary-50 dark:aria-selected:bg-primary-950/60",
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
                    size={16}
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
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={label}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg border border-border bg-background text-left transition-colors hover:border-primary-400 focus-visible:border-primary-500",
          compact ? "min-h-[44px] px-3 py-1.5" : "min-h-[52px] px-3 py-2 md:min-h-[48px]"
        )}
      >
        <MapPin
          size={18}
          weight={selectedCity ? "duotone" : "regular"}
          className="shrink-0 text-primary-500"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
          <div className="truncate text-sm font-semibold text-foreground">
            {selectedCity ? selectedCity.name : placeholder}
          </div>
        </div>
      </button>

      {/* Desktop Dropdown */}
      {isDesktop && open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute left-0 top-full z-50 mt-1.5 w-72 rounded-lg border border-border bg-popover shadow-xl">
            {listContent}
          </div>
        </>
      )}

      {/* Mobile Vaul Bottom Sheet */}
      {!isDesktop && (
        <Drawer.Root open={open} onOpenChange={setOpen}>
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
            <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 flex max-h-[82dvh] flex-col rounded-t-xl bg-popover p-4 shadow-2xl">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" />
              <Drawer.Title className="mb-3 font-heading text-sm font-bold text-foreground">
                {label}
              </Drawer.Title>
              {listContent}
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      )}
    </div>
  );
}
