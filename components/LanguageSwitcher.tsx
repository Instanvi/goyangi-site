"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { CaretDown, Check } from "@phosphor-icons/react";
import { GB, FR } from "country-flag-icons/react/3x2";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  { code: "en" as const, name: "English", short: "EN", Flag: GB },
  { code: "fr" as const, name: "Français", short: "FR", Flag: FR },
];

export default function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const currentLanguage =
    LANGUAGES.find((lang) => lang.code === locale) ?? LANGUAGES[0];
  const CurrentFlag = currentLanguage.Flag;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Select language"
          className="group h-9 w-9 shrink-0 gap-0 rounded-full border border-border bg-card p-0 text-foreground hover:bg-muted active:scale-100 sm:w-auto sm:min-w-[4.75rem] sm:gap-1.5 sm:px-2.5"
        >
          <span className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] ring-1 ring-black/10">
            <CurrentFlag className="h-full w-full object-cover" />
          </span>
          <span className="hidden w-5 tabular-nums uppercase tracking-wide sm:inline">
            {currentLanguage.short}
          </span>
          <CaretDown
            size={12}
            weight="bold"
            aria-hidden="true"
            className="hidden shrink-0 text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-180 sm:block"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 rounded-xl">
        {LANGUAGES.map((lang) => {
          const isActive = lang.code === locale;
          const LangFlag = lang.Flag;
          return (
            <DropdownMenuItem
              key={lang.code}
              onSelect={() =>
                router.replace(pathname, { locale: lang.code })
              }
              className={cn(
                "gap-2.5 rounded-lg",
                isActive &&
                  "bg-primary-50 text-primary-600 focus:bg-primary-50 focus:text-primary-600 dark:bg-primary-950/60 dark:text-primary-300"
              )}
            >
              <span className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] ring-1 ring-black/10">
                <LangFlag className="h-full w-full object-cover" />
              </span>
              <span className="flex-1">{lang.name}</span>
              {isActive && (
                <Check
                  size={15}
                  weight="bold"
                  className="shrink-0 text-primary-600 dark:text-primary-400"
                  aria-hidden="true"
                />
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
