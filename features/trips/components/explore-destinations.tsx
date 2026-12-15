"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { City } from "@/lib/types";
import {
  TOWN_IMAGE_KEYS,
  townImageKey,
  townImageSrc,
  type TownImageKey,
} from "@/lib/town-images";
import { getTodayISO } from "@/lib/utils";

interface ExploreDestinationsProps {
  cities: City[];
}

const FALLBACK_LABELS: Record<TownImageKey, string> = {
  douala: "Douala",
  yaounde: "Yaoundé",
  bamenda: "Bamenda",
  buea: "Buea",
  bafoussam: "Bafoussam",
};

export function ExploreDestinations({ cities }: ExploreDestinationsProps) {
  const t = useTranslations("home");
  const locale = useLocale();
  const today = getTodayISO();

  const trending = useMemo(() => {
    return TOWN_IMAGE_KEYS.map((key) => {
      const match = cities.find((c) => {
        const slug = townImageKey(c.slug || "");
        const name = townImageKey(c.name);
        const id = townImageKey(c.id);
        if (key === "bafoussam") {
          return (
            slug === "bafoussam" ||
            slug === "baffousam" ||
            name === "bafoussam" ||
            name === "baffousam" ||
            id === "bafoussam" ||
            id === "baffousam"
          );
        }
        return slug === key || name === key || id === key;
      });
      return {
        key,
        // URL identity stays the slug; town UUID lives on City.id for APIs.
        id: match?.slug ?? key,
        name: match?.name ?? FALLBACK_LABELS[key],
      };
    });
  }, [cities]);

  const defaultOrigin =
    trending.find((c) => c.key === "douala") ?? trending[0] ?? null;

  return (
    <section
      id="trending-cities"
      className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <h2 className="font-heading text-lg font-medium tracking-tight text-foreground sm:text-xl">
        {t("trendingTitle")}
      </h2>
      <p className="mt-2 max-w-xl text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
        {t("trendingSubtitle")}
      </p>

      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {trending.map((city) => {
          const origin =
            defaultOrigin && defaultOrigin.id !== city.id
              ? defaultOrigin
              : trending.find((c) => c.id !== city.id) ?? null;
          const href = origin
            ? `/${locale}/search?from=${encodeURIComponent(origin.id)}&to=${encodeURIComponent(city.id)}&date=${today}&pax=1`
            : `/${locale}/routes`;

          return (
            <li key={city.key}>
              <Link
                href={href}
                className="group flex min-h-[112px] items-stretch overflow-hidden rounded-md bg-neutral-100 transition-colors hover:bg-neutral-200/80 sm:min-h-[128px] dark:bg-muted/50 dark:hover:bg-muted/70"
              >
                <div className="relative w-[128px] shrink-0 sm:w-[148px]">
                  <Image
                    src={townImageSrc(city.key)}
                    alt={city.name}
                    fill
                    sizes="148px"
                    className="object-cover"
                  />
                </div>
                <div className="flex min-w-0 flex-1 items-center px-5 sm:px-6">
                  <span className="truncate text-base font-medium text-primary-600 underline-offset-2 transition-colors group-hover:underline sm:text-lg dark:text-primary-400">
                    {city.name}
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
