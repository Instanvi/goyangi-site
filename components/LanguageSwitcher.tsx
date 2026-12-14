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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="Select language"
          className="h-10 min-w-[44px] gap-2 border-border bg-card px-2.5 text-xs font-semibold md:h-9"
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
            className="text-muted-foreground"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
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
                "gap-2.5",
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
