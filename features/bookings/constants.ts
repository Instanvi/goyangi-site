export const LUGGAGE_COUNT_OPTIONS = [0, 1, 2, 3, 4, 5] as const;

export const ID_DOC_OPTIONS = [
  { value: "none", labelKey: "none" },
  { value: "national_id", labelKey: "nationalId" },
  { value: "passport", labelKey: "passport" },
  { value: "driver_license", labelKey: "driverLicense" },
] as const;

export const GENDER_OPTIONS = [
  { value: "unspecified", labelKey: "unspecified" },
  { value: "male", labelKey: "male" },
  { value: "female", labelKey: "female" },
  { value: "other", labelKey: "other" },
] as const;

/** Core allows 30 lookups a minute per booking and checks the gateway every 10 s. */
export const PAYMENT_POLL_MS = 5_000;
