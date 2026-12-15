"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { City } from "@/lib/types";
import { getTodayISO } from "@/lib/utils";

interface ExploreDestinationsProps {
  cities: City[];
}

/** Only these towns for now (product request). */
const TRENDING_TOWNS = ["bamenda", "buea", "douala", "yaounde"] as const;

const CITY_IMAGE_FILES = new Set([
  "douala",
  "yaounde",
  "bamenda",
  "bafoussam",
  "kribi",
  "limbe",
  "ngaoundere",
  "garoua",
  "maroua",
  "bertoua",
]);

const FALLBACK_LABELS: Record<(typeof TRENDING_TOWNS)[number], string> = {
  bamenda: "Bamenda",
  buea: "Buea",
  douala: "Douala",
  yaounde: "Yaoundé",
};

function cityImageKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

function destinationImageSrc(key: string): string {
  if (CITY_IMAGE_FILES.has(key)) {
    return `/images/destinations/${key}.jpg`;
  }
  return "/images/destinations/default.jpg";
}

export function ExploreDestinations({ cities }: ExploreDestinationsProps) {
  const t = useTranslations("home");
  const locale = useLocale();
  const today = getTodayISO();

  const trending = useMemo(() => {
    return TRENDING_TOWNS.map((key) => {
      const match = cities.find(
        (c) =>
          cityImageKey(c.slug || "") === key ||
          cityImageKey(c.id) === key ||
          cityImageKey(c.name) === key
      );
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
                    src={destinationImageSrc(city.key)}
                    alt=""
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
