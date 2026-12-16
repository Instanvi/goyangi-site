export const ACCOUNT_TABS = [
  "bookings",
  "tickets",
  "payments",
  "promocodes",
] as const;

export type AccountTab = (typeof ACCOUNT_TABS)[number];

export const ACCOUNT_TAB_LABEL_KEYS = {
  bookings: "tabBookings",
  tickets: "tabTickets",
  payments: "tabPayments",
  promocodes: "tabPromocodes",
} as const satisfies Record<AccountTab, string>;
