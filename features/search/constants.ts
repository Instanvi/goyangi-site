export const TRIP_TYPES = ["one-way", "round-trip"] as const;

export type TripType = (typeof TRIP_TYPES)[number];

export function isTripType(value: string): value is TripType {
  return (TRIP_TYPES as readonly string[]).includes(value);
}
