import type { ComponentType } from "react";
import {
  Armchair,
  BagSimple,
  Coffee,
  Drop,
  FilmStrip,
  Lightning,
  MusicNotes,
  PlugCharging,
  Seat,
  Snowflake,
  Sparkle,
  Television,
  Toilet,
  UserCircleCheck,
  Wheelchair,
  WifiHigh,
  CirclesThreePlus,
} from "@phosphor-icons/react";

type IconComp = ComponentType<{
  size?: number;
  weight?: "regular" | "fill" | "duotone";
  className?: string;
}>;

const ICON_BY_KEY: Record<string, IconComp> = {
  ac: Snowflake,
  wifi: WifiHigh,
  usb: PlugCharging,
  power_outlet: Lightning,
  toilet: Toilet,
  reclining: Armchair,
  snacks: Coffee,
  tv: Television,
  entertainment: FilmStrip,
  music: MusicNotes,
  blanket: Sparkle,
  water: Drop,
  reading_light: Lightning,
  curtain: CirclesThreePlus,
  luggage: BagSimple,
  priority_boarding: UserCircleCheck,
  wheelchair: Wheelchair,
  extra_legroom: Seat,
  generic: CirclesThreePlus,
};

export function amenityIcon(iconKey: string): IconComp {
  return ICON_BY_KEY[iconKey] ?? ICON_BY_KEY.generic;
}

export function amenityLabel(
  item: { nameEn: string; nameFr: string; code: string } | undefined,
  locale: string,
  code: string
): string {
  if (!item) return code.replace(/_/g, " ");
  return locale.startsWith("fr") ? item.nameFr : item.nameEn;
}
