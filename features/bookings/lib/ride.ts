import type { RidePoint } from "@/lib/types";

/** The passenger's own ride; core's route name covers the whole bus line. */
export function rideName(
  ticket:
    | {
        routeName: string;
        boarding?: RidePoint | null;
        alighting?: RidePoint | null;
      }
    | undefined
): string | undefined {
  if (!ticket) return undefined;
  return ticket.boarding && ticket.alighting
    ? `${ticket.boarding.city} → ${ticket.alighting.city}`
    : ticket.routeName;
}
