"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { CaretDown, Check } from "@phosphor-icons/react";
import { GB, FR } from "country-flag-icons/react/3x2";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  { code: "en" as const, name: "English", short: "EN", Flag: GB },
  { code: "fr" as const, name: "Français", short: "FR", Flag: FR },
];

export default function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentLanguage =
    LANGUAGES.find((lang) => lang.code === locale) ?? LANGUAGES[0];
  const CurrentFlag = currentLanguage.Flag;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const handleLanguageChange = (newLocale: "en" | "fr") => {
    router.replace(pathname, { locale: newLocale });
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Select language"
        aria-expanded={isOpen}
        className={cn(
          "inline-flex h-10 min-w-[44px] items-center justify-center gap-2 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-primary-300 hover:bg-muted/60 md:h-9",
          isOpen && "border-primary-400 ring-2 ring-primary-500/20"
        )}
      >
        <span className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] ring-1 ring-black/10">
          <CurrentFlag className="h-full w-full object-cover" />
        </span>
        <span className="hidden uppercase tracking-wide sm:inline">
          {currentLanguage.short}
        </span>
        <CaretDown
          size={13}
          weight="bold"
          aria-hidden="true"
          className={cn(
            "text-muted-foreground transition-transform duration-150",
            isOpen && "rotate-180 text-primary-600 dark:text-primary-400"
          )}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: -4, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -4, scale: 0.98 }
            }
            transition={{ duration: 0.14 }}
            className="absolute right-0 top-full z-50 mt-1.5 w-44 overflow-hidden rounded-lg border border-border bg-popover p-1 shadow-lg"
          >
            {LANGUAGES.map((lang) => {
              const isActive = lang.code === locale;
              const LangFlag = lang.Flag;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleLanguageChange(lang.code)}
                  className={cn(
                    "flex min-h-[40px] w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-300"
                      : "text-foreground hover:bg-muted"
                  )}
                >
                  <span className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] ring-1 ring-black/10">
                    <LangFlag className="h-full w-full object-cover" />
                  </span>
                  <span className="flex-1 text-left">{lang.name}</span>
                  {isActive && (
                    <Check
                      size={15}
                      weight="bold"
                      className="shrink-0 text-primary-600 dark:text-primary-400"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
