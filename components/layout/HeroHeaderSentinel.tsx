"use client";

import { useEffect, useRef } from "react";
import { useHeroChrome } from "@/store/hero-chrome";

/**
 * Place near the bottom of a page hero. While this sentinel intersects the
 * viewport (below the sticky header), the site header stays transparent.
 */
export function HeroHeaderSentinel() {
  const ref = useRef<HTMLDivElement>(null);
  const setOverHero = useHeroChrome((s) => s.setOverHero);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    setOverHero(true);

    const observer = new IntersectionObserver(
      ([entry]) => {
        setOverHero(Boolean(entry?.isIntersecting));
      },
      {
        rootMargin: "-56px 0px 0px 0px",
        threshold: 0,
      }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      setOverHero(false);
    };
  }, [setOverHero]);

  return (
    <div ref={ref} className="pointer-events-none h-px w-full" aria-hidden="true" />
  );
}
