"use client";

import { useEffect, useRef, useState } from "react";
import { SearchCard } from "@/components/search/SearchCard";
import type { City } from "@/lib/types";
import { useHeroChrome } from "@/store/hero-chrome";
import { cn } from "@/lib/utils";

interface StickyHomeSearchProps {
  cities?: City[];
}

/**
 * Sticky search under the site header.
 * When stuck: full-bleed bar chrome; form fields stay max-w-6xl.
 * When floating over the hero: elevated card + negative margin.
 * Lift-into-hero only while `overHero` so scroll-back doesn’t pad under a solid header.
 */
export function StickyHomeSearch({ cities = [] }: StickyHomeSearchProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [pastOrigin, setPastOrigin] = useState(false);
  const overHero = useHeroChrome((s) => s.overHero);
  const stuck = pastOrigin && !overHero;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setPastOrigin(!entry.isIntersecting);
      },
      {
        rootMargin: "-56px 0px 0px 0px",
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={sentinelRef} className="pointer-events-none h-0" aria-hidden="true" />
      <div
        className={cn(
          "sticky top-[calc(var(--spacing)*14+1px)] z-30 w-full transition-[box-shadow,background-color,border-color,margin] duration-200 lg:top-[calc(var(--spacing)*15+1px)]",
          stuck
            ? "border-b border-border bg-background/95 shadow-sm backdrop-blur-md"
            : "bg-transparent",
          overHero && "-mt-16 sm:-mt-20"
        )}
      >
        <div
          className={cn(
            "mx-auto w-full",
            stuck
              ? "max-w-none px-0 pb-10 pt-3 sm:pb-11"
              : "max-w-6xl px-4 pb-14 pt-0 sm:px-6 sm:pb-16 lg:px-8"
          )}
        >
          <div
            className={cn(
              "w-full",
              !stuck && "min-h-[168px] sm:min-h-[152px]"
            )}
          >
            <SearchCard cities={cities} fullBleed={stuck} />
          </div>
        </div>
      </div>
    </>
  );
}
