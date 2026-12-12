"use client";

import * as React from "react";
import PhoneNumberInput from "react-phone-number-input/input";
import {
  getCountries,
  getCountryCallingCode,
  isPossiblePhoneNumber,
  isValidPhoneNumber,
  parsePhoneNumber,
  type Country,
  type Value as E164Value,
} from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import { Drawer } from "vaul";
import {
  CaretDown,
  Check,
  CheckCircle,
  MagnifyingGlass,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const PINNED_COUNTRIES: Country[] = [
  "CM",
  "NG",
  "GA",
  "CG",
  "TD",
  "CI",
  "SN",
  "FR",
  "GB",
  "US",
];

const PLACEHOLDERS: Partial<Record<Country, string>> = {
  CM: "677 12 34 56",
  NG: "803 123 4567",
  GA: "06 12 34 56",
  CG: "06 123 4567",
  TD: "66 12 34 56",
  CI: "07 12 34 56 78",
  SN: "77 123 45 67",
  FR: "6 12 34 56 78",
  GB: "7700 900123",
  US: "(555) 234-5678",
};

interface CountryMeta {
  code: Country;
  name: string;
  dialCode: string;
  pinned: boolean;
}

function buildCountryList(): CountryMeta[] {
  let displayNames: Intl.DisplayNames | null = null;
  try {
    displayNames = new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    displayNames = null;
  }

  const all = getCountries();
  const pinnedSet = new Set<Country>(PINNED_COUNTRIES);

  const toMeta = (code: Country, pinned: boolean): CountryMeta => ({
    code,
    name: displayNames?.of(code) || code,
    dialCode: `+${getCountryCallingCode(code)}`,
    pinned,
  });

  const pinnedList = PINNED_COUNTRIES.filter((c) => all.includes(c)).map((c) =>
    toMeta(c, true)
  );
  const restList = all
    .filter((c) => !pinnedSet.has(c))
    .map((c) => toMeta(c, false))
    .sort((a, b) => a.name.localeCompare(b.name));

  return [...pinnedList, ...restList];
}

const ALL_COUNTRIES = buildCountryList();

function CountryFlag({
  country,
  className,
}: {
  country: Country;
  className?: string;
}) {
  const Flag = flags[country];
  if (!Flag) {
    return (
      <span
        className={cn(
          "inline-flex h-3.5 w-5 items-center justify-center rounded-[2px] bg-muted text-[9px] font-bold text-muted-foreground",
          className
        )}
      >
        {country}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] shadow-2xs [&_svg]:h-full [&_svg]:w-full [&_svg]:object-cover",
        className
      )}
    >
      <Flag title={country} />
    </span>
  );
}

/**
 * Normalize legacy values like "+237 " or "+237 677 123 456" into a clean
 * E.164 string (or undefined when empty / only a dial code) so
 * react-phone-number-input stays happy.
 */
function sanitizeE164Value(raw: string | undefined): E164Value | undefined {
  if (!raw) return undefined;
  const compact = raw.replace(/[\s\-()]/g, "");
  if (!compact || compact === "+") return undefined;
  // Treat bare "+237" with no national digits as empty so placeholder shows cleanly
  if (/^\+\d{1,3}$/.test(compact)) return undefined;
  if (compact.startsWith("+")) return compact as E164Value;
  return `+${compact}` as E164Value;
}

/** Only complete-enough numbers are safe to pass back into the phone library. */
function possibleE164(raw: string | undefined): E164Value | undefined {
  const value = sanitizeE164Value(raw);
  if (!value) return undefined;
  try {
    return isPossiblePhoneNumber(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export interface PhoneInputProps {
  id?: string;
  value: string;
  onChange: (fullE164Value: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  error?: boolean;
  helperText?: string;
  placeholder?: string;
  className?: string;
  autoComplete?: string;
  defaultCountry?: Country;
  showValidationIcon?: boolean;
}

export function PhoneInput({
  id,
  value,
  onChange,
  onBlur,
  disabled = false,
  error = false,
  helperText,
  placeholder,
  className,
  autoComplete = "tel",
  defaultCountry = "CM",
  showValidationIcon = true,
}: PhoneInputProps) {
  const [selectedCountry, setSelectedCountry] =
    React.useState<Country>(defaultCountry);
  const [desktopOpen, setDesktopOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const sanitizedValue = sanitizeE164Value(value);
  // Incomplete values like "+237 6" make the library rewrite state in a loop.
  const libraryValue = possibleE164(sanitizedValue);

  // Flag changes only when the user picks a country.
  const country: Country = selectedCountry;

  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;

  const handleNumberChange = React.useCallback(
    (next: E164Value | undefined) => {
      const incoming = possibleE164(next ?? "");
      // Empty or calling-code-only echoes must not write back into the form.
      if (incoming === libraryValue) return;
      if (!incoming && !libraryValue) return;
      onChangeRef.current(incoming ?? "");
    },
    [libraryValue]
  );

  const closeDesktopPicker = React.useCallback(() => {
    setDesktopOpen(false);
    setSearch("");
  }, []);

  // Close desktop dropdown on outside click or Escape
  React.useEffect(() => {
    if (!desktopOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        closeDesktopPicker();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDesktopPicker();
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [desktopOpen, closeDesktopPicker]);

  // Focus search input when desktop dropdown opens
  React.useEffect(() => {
    if (desktopOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [desktopOpen]);

  const filteredCountries = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ALL_COUNTRIES;
    return ALL_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [search]);

  const isValid = React.useMemo(() => {
    if (!sanitizedValue) return false;
    try {
      return isValidPhoneNumber(sanitizedValue);
    } catch {
      return false;
    }
  }, [sanitizedValue]);

  const handleSelectCountry = (next: Country) => {
    setSelectedCountry(next);
    setDesktopOpen(false);
    setMobileOpen(false);
    setSearch("");

    // If there is already a national number, re-prefix it with the new country code
    if (sanitizedValue) {
      const parsed = parsePhoneNumber(sanitizedValue);
      const nationalDigits = parsed?.nationalNumber;
      if (nationalDigits) {
        onChange(`+${getCountryCallingCode(next)}${nationalDigits}`);
        return;
      }
    }
    onChange("");
  };

  const openPicker = () => {
    if (disabled) return;
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileOpen(true);
    } else {
      setDesktopOpen((o) => !o);
    }
  };

  const dialCode = `+${getCountryCallingCode(country)}`;
  const activePlaceholder =
    placeholder || PLACEHOLDERS[country] || "Enter phone number";
  const helperId = id ? `${id}-helper` : undefined;

  const countryListContent = (
    <>
      <div className="sticky top-0 z-10 border-b border-border bg-popover p-2">
        <div className="relative flex items-center">
          <MagnifyingGlass
            size={15}
            className="pointer-events-none absolute left-2.5 text-muted-foreground"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search country or code..."
            aria-label="Search country or dial code"
            className="h-10 w-full rounded-lg border border-input-border bg-background pl-8 pr-8 text-sm text-foreground outline-none focus:border-primary-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2 rounded p-1 text-muted-foreground hover:text-foreground"
            >
              <X size={13} weight="bold" />
            </button>
          )}
        </div>
      </div>

      <div role="listbox" className="p-1">
        {filteredCountries.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-muted-foreground">
            No matching country found.
          </div>
        ) : (
          filteredCountries.map((c, idx) => {
            const active = c.code === country;
            const showDivider =
              !search &&
              idx > 0 &&
              !c.pinned &&
              filteredCountries[idx - 1]?.pinned;

            return (
              <React.Fragment key={c.code}>
                {showDivider && (
                  <div className="my-1 border-t border-border" />
                )}
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelectCountry(c.code)}
                  className={cn(
                    "flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-sm transition-colors hover:bg-muted",
                    active && "bg-primary-50/70 dark:bg-primary-950/50"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <CountryFlag country={c.code} />
                    <span className="truncate font-medium text-foreground">
                      {c.name}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <span className="tabular-nums text-xs text-muted-foreground">
                      {c.dialCode}
                    </span>
                    {active && (
                      <Check
                        size={14}
                        weight="bold"
                        className="text-primary-600 dark:text-primary-400"
                      />
                    )}
                  </span>
                </button>
              </React.Fragment>
            );
          })
        )}
      </div>
    </>
  );

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={cn(
          "flex h-12 w-full items-stretch overflow-hidden rounded-xl border border-input-border bg-background transition-colors",
          "focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/25",
          error &&
            "border-error-500 focus-within:border-error-500 focus-within:ring-error-500/25",
          !error &&
            isValid &&
            showValidationIcon &&
            "border-emerald-500/70 dark:border-emerald-500/50",
          disabled && "cursor-not-allowed opacity-50",
          className
        )}
      >
        {/* Country Selector Button */}
        <button
          type="button"
          disabled={disabled}
          onClick={openPicker}
          aria-label={`Select country code, current ${country} ${dialCode}`}
          aria-expanded={desktopOpen || mobileOpen}
          className="inline-flex min-w-[84px] shrink-0 items-center justify-center gap-1.5 border-r border-border bg-muted/40 px-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 disabled:pointer-events-none"
        >
          <CountryFlag country={country} />
          <span className="tabular-nums text-xs font-bold text-foreground">
            {dialCode}
          </span>
          <CaretDown
            size={12}
            weight="bold"
            className={cn(
              "text-muted-foreground transition-transform",
              (desktopOpen || mobileOpen) && "rotate-180"
            )}
          />
        </button>

        {/* Formatted National Number Input (emits strict E.164) */}
        <PhoneNumberInput
          id={id}
          defaultCountry={country}
          value={libraryValue}
          onChange={handleNumberChange}
          onBlur={onBlur}
          disabled={disabled}
          autoComplete={autoComplete}
          inputMode="tel"
          aria-invalid={error}
          aria-describedby={helperText ? helperId : undefined}
          placeholder={activePlaceholder}
          className="tabular-nums min-w-0 flex-1 bg-transparent px-3.5 text-base text-foreground outline-none placeholder:text-muted-foreground/70 disabled:cursor-not-allowed"
        />

        {/* Live Valid / Error Status Icon */}
        {showValidationIcon && (error || isValid) && (
          <div className="flex shrink-0 items-center pr-3" aria-hidden="true">
            {error ? (
              <WarningCircle
                size={18}
                weight="fill"
                className="text-error-500"
              />
            ) : (
              <CheckCircle
                size={18}
                weight="fill"
                className="text-emerald-600 dark:text-emerald-400"
              />
            )}
          </div>
        )}
      </div>

      {/* Desktop Searchable Dropdown */}
      {desktopOpen && (
        <div className="absolute left-0 top-full z-50 mt-1.5 max-h-72 w-72 overflow-y-auto rounded-xl border border-border bg-popover shadow-xl">
          {countryListContent}
        </div>
      )}

      {/* Mobile Bottom Sheet (Vaul) */}
      <Drawer.Root
        open={mobileOpen}
        onOpenChange={(open) => {
          setMobileOpen(open);
          if (!open) setSearch("");
        }}
      >
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px]" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[82dvh] flex-col rounded-t-2xl border-t border-border bg-popover outline-none">
            <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-muted-foreground/30" />
            <div className="flex items-center justify-between px-4 pb-2 pt-3">
              <Drawer.Title className="font-heading text-base font-bold text-foreground">
                Select country
              </Drawer.Title>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close country selector"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X size={18} weight="bold" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]">
              {countryListContent}
        </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {helperText && (
        <p
          id={helperId}
          className={cn(
            "mt-1.5 text-xs",
            error ? "text-error-600 dark:text-red-400" : "text-muted-foreground"
          )}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}

export { isValidPhoneNumber };
