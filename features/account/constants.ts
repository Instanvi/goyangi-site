export const ACCOUNT_TABS = ["bookings", "tickets", "payments"] as const;

export type AccountTab = (typeof ACCOUNT_TABS)[number];
