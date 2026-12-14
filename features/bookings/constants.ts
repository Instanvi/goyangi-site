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