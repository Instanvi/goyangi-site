"use client";

import { useEffect, useMemo, useState } from "react";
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

const HUB_TIER: Record<string, string> = {
  douala: "Major hub",
  yaounde: "Major hub",
  bafoussam: "Regional capital",
  bamenda: "Regional capital",
  buea: "Regional capital",
  garoua: "Regional capital",
  maroua: "Regional capital",
  ngaoundere: "Regional capital",
  bertoua: "Regional capital",
  ebolowa: "Regional capital",
};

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

  // Group available towns by region (matching UI_LOCATION_SEARCH_BOOKING.md Section 1)
  const groupedByRegion = useMemo(() => {
    const map = new Map<string, City[]>();
    cities
      .filter((c) => c.id !== excludeCityId)
      .forEach((city) => {
        const list = map.get(city.region) ?? [];
        list.push(city);
        map.set(city.region, list);
      });
    return Array.from(map.entries());
  }, [cities, excludeCityId]);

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
      className="flex flex-col overflow-hidden rounded-lg bg-popover text-popover-foreground"
    >
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <MagnifyingGlass size={16} className="shrink-0 text-muted-foreground" />
        <Command.Input
          placeholder={placeholder}
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      <Command.List className="max-h-72 overflow-y-auto p-1.5">
        <Command.Empty className="py-6 text-center text-xs text-muted-foreground">
          No towns match your search.
        </Command.Empty>
        {groupedByRegion.map(([region, regionCities]) => (
          <Command.Group
            key={region}
            heading={region}
            className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
          >
            {regionCities.map((city) => {
              const isSelected = city.id === value;
              const tier = HUB_TIER[city.id.toLowerCase()];
              return (
                <Command.Item
                  key={city.id}
                  value={`${city.name} ${city.region} ${city.stations.join(" ")}`}
                  onSelect={() => handleSelect(city.id)}
                  className={cn(
                    "flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left transition-colors aria-selected:bg-primary-50 dark:aria-selected:bg-primary-950/60",
                    isSelected && "bg-primary-50/70 dark:bg-primary-950/40"
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {city.name}
                      </span>
                      {tier && (
                        <span className="shrink-0 rounded bg-primary-50 px-1.5 py-0.5 text-[10px] font-semibold text-primary-700 dark:bg-primary-950/70 dark:text-primary-300">
                          {tier}
                        </span>
                      )}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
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
          </Command.Group>
        ))}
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
          <div className="absolute left-0 top-full z-50 mt-1.5 w-80 rounded-lg border border-border bg-popover shadow-xl">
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
