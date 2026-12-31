export const ACCOUNT_TABS = [
  "reservations",
  "bookings",
  "tickets",
  "payments",
  "promocodes",
  "reviews",
] as const;

export type AccountTab = (typeof ACCOUNT_TABS)[number];

export const ACCOUNT_TAB_LABEL_KEYS = {
  reservations: "tabReservations",
  bookings: "tabBookings",
  tickets: "tabTickets",
  payments: "tabPayments",
  promocodes: "tabPromocodes",
  reviews: "tabReviews",
} as const satisfies Record<AccountTab, string>;
