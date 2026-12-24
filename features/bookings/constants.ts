export const LUGGAGE_COUNT_OPTIONS = [0, 1, 2, 3, 4, 5] as const;

export const ID_DOC_OPTIONS = [
  { value: "none", label: "None" },
  { value: "national_id", label: "National ID (CNI)" },
  { value: "passport", label: "Passport" },
  { value: "driver_license", label: "Driver's license" },
] as const;

export const GENDER_OPTIONS = [
  { value: "unspecified", label: "Unspecified" },
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
] as const;

/** Core allows 30 lookups a minute per booking and checks the gateway every 10 s. */
export const PAYMENT_POLL_MS = 5_000;
