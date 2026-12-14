"use client";

import { useEffect, useRef, useState } from "react";
import { SearchCard } from "@/components/search/SearchCard";
import type { City } from "@/lib/types";
import { cn } from "@/lib/utils";

interface StickyHomeSearchProps {
  cities: City[];
}

/**
 * Keeps the home search form stuck under the site header while the rest of
 * the page scrolls. When stuck, the strip is full-viewport width; the CTA
 * stays auto-sized (not full width).
 */
export function StickyHomeSearch({ cities }: StickyHomeSearchProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setStuck(!entry.isIntersecting);
      },
      {
        // Match SiteHeader height (h-14 / lg:h-15)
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
          "sticky top-14 z-30 w-full -mt-12 transition-[box-shadow,background-color,border-color] duration-200 sm:-mt-14 lg:top-[3.75rem]",
          stuck &&
            "border-b border-border bg-background/95 shadow-sm backdrop-blur-md"
        )}
      >
        <div
          className={cn(
            "w-full transition-[padding,max-width] duration-200",
            stuck
              ? // Full-bleed sticky strip
                "max-w-none px-3 pb-10 pt-3 sm:px-4 sm:pb-11"
              : "mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-16 lg:px-8"
          )}
        >
          <div className={cn(!stuck && "min-h-[168px] sm:min-h-[152px]")}>
            <SearchCard cities={cities} stuck={stuck} />
          </div>
        </div>
      </div>
    </>
  );
}
