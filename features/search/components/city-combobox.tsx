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
        <CommandEmpty>No towns match your search.</CommandEmpty>
        {groupedByRegion.map(([region, regionCities]) => (
          <CommandGroup key={region} heading={region}>
            {regionCities.map((city) => {
              const isSelected = city.id === value;
              const tier = HUB_TIER[city.id.toLowerCase()];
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
                    <div className="truncate text-xs text-primary-900/55 dark:text-primary-100/55">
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
        "flex w-full items-center gap-2.5 rounded-lg border border-border bg-background text-left transition-colors hover:border-primary-400 focus-visible:border-primary-500",
        open && "border-primary-500 ring-2 ring-primary-500/15",
        compact
          ? "min-h-[44px] px-3 py-1.5"
          : "min-h-[52px] px-3 py-2 md:min-h-[48px]"
      )}
    >
      <MapPin
        size={18}
        weight={selectedCity ? "duotone" : "regular"}
        className="shrink-0 text-primary-500"
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-primary-900/55 dark:text-primary-100/55">
          {label}
        </div>
        <div className="truncate text-sm font-semibold text-foreground">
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
