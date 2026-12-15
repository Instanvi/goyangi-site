/** Local town photos under `public/towns/`. */
const TOWN_IMAGE_BY_KEY: Record<string, string> = {
  douala: "/towns/douala.jpg",
  yaounde: "/towns/yaounde.jpg",
  bamenda: "/towns/bamenda.jpeg",
  buea: "/towns/buea.jpeg",
  // Filename uses a double-f spelling; accept both city-name variants.
  baffousam: "/towns/baffousam.jpg",
  bafoussam: "/towns/baffousam.jpg",
};

export const TOWN_IMAGE_KEYS = [
  "douala",
  "yaounde",
  "bamenda",
  "buea",
  "bafoussam",
] as const;

export type TownImageKey = (typeof TOWN_IMAGE_KEYS)[number];

/** Normalize a city name/slug for image lookup. */
export function townImageKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

/** Path under `public/` for a town photo, or Douala as a safe default. */
export function townImageSrc(keyOrName: string): string {
  const key = townImageKey(keyOrName);
  return TOWN_IMAGE_BY_KEY[key] ?? TOWN_IMAGE_BY_KEY.douala!;
}
