"use client";

import { create } from "zustand";

/**
 * Site header solidifies after scrolling past a page hero.
 * Hero pages register a sentinel and call setOverHero(true) while the hero is in view.
 * Default is solid (non-hero pages).
 */
type HeroChromeState = {
  overHero: boolean;
  setOverHero: (overHero: boolean) => void;
};

export const useHeroChrome = create<HeroChromeState>((set) => ({
  overHero: false,
  setOverHero: (overHero) => set({ overHero }),
}));
