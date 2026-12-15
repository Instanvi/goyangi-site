"use client";

import { useMemo, useState } from "react";
import { Drawer } from "vaul";
import { MapPin, Check } from "@phosphor-icons/react";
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
  const isDesktop = useIsDesktop();
  const selectedCity = cities.find((c) => c.id === value);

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
    >
      <CommandInput placeholder={placeholder} />
      <CommandList>
        <CommandEmpty>
          {cities.length === 0
            ? "Town directory unavailable. Check that Core is running and seeded."
            : "No towns match your search."}
        </CommandEmpty>
        {groupedByRegion.map(([region, regionCities]) => (
          <CommandGroup key={region} heading={region}>
            {regionCities.map((city) => {
              const isSelected = city.id === value;
              const tier = HUB_TIER[(city.slug || city.id).toLowerCase()];
              return (
                <CommandItem
                  key={city.id}
                  value={`${city.name} ${city.region} ${city.stations.join(" ")}`}
                  onSelect={() => handleSelect(city.id)}
                  className={cn(
                    "min-h-[44px] justify-between",
                    isSelected && "bg-primary-50/70 dark:bg-primary-950/40"
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold">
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
                      className="shrink-0 text-foreground"
                    />
                  )}
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}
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
        "flex h-[52px] w-full items-center gap-2.5 rounded-md border border-border bg-background px-3 py-2 text-left outline-none transition-colors hover:bg-muted/40 focus-visible:border-primary-500 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/25 md:h-12",
        open &&
          "border-primary-500 ring-2 ring-inset ring-primary-500/25",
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
          <PopoverContent className="w-80 p-0" align="start">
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
            <Drawer.Title className="mb-3 font-heading text-sm font-bold text-foreground">
              {label}
            </Drawer.Title>
            {listContent}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}
