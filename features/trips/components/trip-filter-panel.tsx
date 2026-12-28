"use client";

import { useMemo, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Drawer } from "vaul";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { TimeInput } from "@/components/ui/time-input";
import { amenityLabel } from "@/features/amenities/lib/amenity-icons";
import {
  amenityOptionsFor,
  busClassOptionsFor,
  hasDepartureTimeFilter,
  priceCeilingFor,
  toggleItem,
  type TripFilters,
} from "@/features/trips/lib/results";
import type { AmenityCatalogItem, OnlineTrip, Operator } from "@/lib/types";
import { cn, formatXAF } from "@/lib/utils";

const HEADING_CLASS = "text-sm font-medium tracking-wide text-foreground";

function FilterSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="border-t border-border pt-4 first:border-t-0 first:pt-0">
      <div className="flex items-center justify-between gap-2">
        <h3 className={HEADING_CLASS}>{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

function FilterCheckbox({
  checked,
  onToggle,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <Label className="flex min-h-[32px] cursor-pointer items-center gap-2.5 text-sm font-normal text-muted-foreground hover:text-foreground">
      <Checkbox checked={checked} onCheckedChange={onToggle} />
      <span>{children}</span>
    </Label>
  );
}

export function TripFilterPanel({
  trips,
  operators,
  amenityCatalog,
  filters,
  onChange,
}: {
  trips: OnlineTrip[];
  operators: Operator[];
  amenityCatalog: AmenityCatalogItem[];
  filters: TripFilters;
  onChange: (patch: Partial<TripFilters>) => void;
}) {
  const t = useTranslations("search");
  const locale = useLocale();
  const busClasses = useMemo(() => busClassOptionsFor(trips), [trips]);
  const amenities = useMemo(
    () => amenityOptionsFor(amenityCatalog, trips),
    [amenityCatalog, trips]
  );
  const priceCeiling = priceCeilingFor(trips);
  const price = filters.priceLimit ?? priceCeiling;

  return (
    <div className="space-y-5">
      <FilterSection title={t("operator")}>
        <div className="mt-2 space-y-1.5">
          {operators.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noOperators")}</p>
          ) : (
            operators.map((op) => (
              <FilterCheckbox
                key={op.id}
                checked={
                  filters.operators.includes(op.id) || filters.operators.includes(op.slug)
                }
                onToggle={() =>
                  onChange({ operators: toggleItem(filters.operators, op.id) })
                }
              >
                {op.name}
              </FilterCheckbox>
            ))
          )}
        </div>
      </FilterSection>

      <FilterSection
        title={t("departureTime")}
        action={
          hasDepartureTimeFilter(filters) ? (
            <button
              type="button"
              onClick={() => onChange({ departAfter: "", departBefore: "" })}
              className="text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
            >
              {t("clearDepartureTime")}
            </button>
          ) : null
        }
      >
        <div className="mt-2 flex gap-2">
          <TimeInput
            id="depart-after"
            label={t("departAfter")}
            value={filters.departAfter}
            onChange={(departAfter) => onChange({ departAfter })}
          />
          <TimeInput
            id="depart-before"
            label={t("departBefore")}
            value={filters.departBefore}
            onChange={(departBefore) => onChange({ departBefore })}
          />
        </div>
      </FilterSection>

      <FilterSection title={t("busClass")}>
        <div className="mt-2 space-y-1.5">
          {busClasses.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noBusClasses")}</p>
          ) : (
            busClasses.map((cls) => (
              <FilterCheckbox
                key={cls.value}
                checked={filters.classes.includes(cls.value)}
                onToggle={() =>
                  onChange({ classes: toggleItem(filters.classes, cls.value) })
                }
              >
                {cls.label}
                <span className="ml-1 tabular-nums text-sm text-muted-foreground">
                  ({cls.count})
                </span>
              </FilterCheckbox>
            ))
          )}
        </div>
      </FilterSection>

      <FilterSection
        title={t("maxPrice")}
        action={
          <span className="tabular-nums text-sm font-medium text-primary-600 dark:text-primary-400">
            {formatXAF(price, locale)}
          </span>
        }
      >
        <input
          type="range"
          min={2000}
          max={priceCeiling}
          step={500}
          value={price}
          onChange={(e) => {
            const next = Number(e.target.value);
            // The top end means "no limit".
            onChange({ priceLimit: next >= priceCeiling ? null : next });
          }}
          className="mt-2.5 w-full accent-primary-500"
        />
      </FilterSection>

      <FilterSection title={t("amenities")}>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {amenities.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noAmenities")}</p>
          ) : (
            amenities.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() =>
                  onChange({ amenities: toggleItem(filters.amenities, item.code) })
                }
                className={cn(
                  "min-h-[32px] rounded-full border px-3 text-sm font-medium transition-colors",
                  filters.amenities.includes(item.code)
                    ? "border-primary-500 bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-300"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                {amenityLabel(item, locale, item.code)}
              </button>
            ))
          )}
        </div>
      </FilterSection>
    </div>
  );
}

export function MobileFilterDrawer({
  open,
  onOpenChange,
  onReset,
  resultCount,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReset: () => void;
  resultCount: number;
  children: ReactNode;
}) {
  const t = useTranslations("search");
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
        <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col rounded-t-xl bg-popover shadow-2xl">
          <div className="mx-auto my-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" />
          <div className="flex items-center justify-between border-b border-border px-5 pb-3">
            <Drawer.Title className="font-heading text-sm font-medium text-foreground">
              {t("filters")}
            </Drawer.Title>
            <button
              type="button"
              onClick={onReset}
              className="text-sm font-medium text-primary-600 dark:text-primary-400"
            >
              {t("clearFilters")}
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          <div className="border-t border-border p-4">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="min-h-[46px] w-full rounded-lg bg-primary-500 text-sm font-medium text-white"
            >
              {t("applyFilters", { count: resultCount })}
            </button>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
