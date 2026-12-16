/** Shared status chip colors for bookings, tickets, and payments. */
export function accountStatusPill(status: string): string {
  if (status === "confirmed" || status === "paid" || status === "valid") {
    return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300";
  }
  if (status === "pending") {
    return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300";
  }
  return "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300";
}
