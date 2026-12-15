"use client";

import { useEffect, useRef, useState } from "react";
import { SearchCard } from "@/components/search/SearchCard";
import type { City } from "@/lib/types";
import { cn } from "@/lib/utils";

interface StickyHomeSearchProps {
  cities?: City[];
}

/**
 * Sticky search under the site header.
 * Card chrome is full viewport width; form fields stay in max-w-6xl.
 */
export function StickyHomeSearch({ cities = [] }: StickyHomeSearchProps) {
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
          "sticky top-14 z-30 w-full -mt-12 sm:-mt-14 lg:top-[3.75rem]",
          stuck &&
            "border-b border-border bg-background/95 shadow-sm backdrop-blur-md"
        )}
      >
        <div className={cn(stuck ? "pb-3 pt-3" : "pb-10 sm:pb-12")}>
          <div className="min-h-[168px] w-full sm:min-h-[152px]">
            <SearchCard cities={cities} fullBleed />
          </div>
        </div>
      </div>
    </>
  );
}
