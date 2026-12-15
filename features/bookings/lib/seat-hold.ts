import type { OnlineTicket } from "@/lib/types";

/** Local-only contact used for guest seat holds before real details are entered. */
export const HOLD_EMAIL_DOMAIN = "reservations.goyanki.local";

export function guestHoldContact(idempotencyKey: string): string {
  const slug =
    idempotencyKey.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) || "hold";
  return `hold+${slug}@${HOLD_EMAIL_DOMAIN}`;
}

export function seatsMatchHold(
  selectedSeats: string[],
  tickets: Pick<OnlineTicket, "seatNumber">[] | undefined
): boolean {
  if (!tickets || tickets.length !== selectedSeats.length) return false;
  const held = new Set(
    tickets.map((t) => t.seatNumber.trim().toUpperCase())
  );
  return selectedSeats.every((s) => held.has(s.trim().toUpperCase()));
}

/** Prefer email, then phone, for cancel/confirm contact matching. */
export function primaryHoldContact(opts: {
  email?: string | null;
  phone?: string | null;
}): string | null {
  const email = opts.email?.trim().toLowerCase();
  if (email) return email;
  const phone = opts.phone?.trim();
  return phone || null;
}
