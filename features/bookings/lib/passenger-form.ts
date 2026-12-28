import type { FieldErrors } from "react-hook-form";
import { z } from "zod";
import type { PassengerDraft } from "@/features/bookings/store";
import type { OnlineCustomerInput } from "@/lib/types";
import { isValidPhone, normalizePhone, realEmail } from "@/lib/utils";

/** Messages are keys of the `checkout` translations. */
export const travelerSchema = z.object({
  firstName: z.string().trim().min(2, "errorFirstName"),
  lastName: z.string().trim().min(2, "errorLastName"),
  phone: z.string().refine(isValidPhone, "errorPhone"),
  gender: z.enum(["", "male", "female", "other"]).optional(),
  idDocType: z
    .enum(["", "national_id", "passport", "driver_license"])
    .optional(),
  idDocNumber: z.string().optional(),
  luggageCount: z.number().int().min(0).max(5),
});

export const contactSchema = z.object({
  contactFirstName: z.string().trim().min(2, "errorFirstName"),
  contactLastName: z.string().trim().min(2, "errorLastName"),
  contactPhone: z.string().refine(isValidPhone, "errorPhone"),
  contactEmail: z.string().email("errorEmail").optional().or(z.literal("")),
});

export type TravelerValues = z.infer<typeof travelerSchema>;
export type ContactValues = z.infer<typeof contactSchema>;

const CONTACT_FIELDS = [
  "contactFirstName",
  "contactLastName",
  "contactPhone",
  "contactEmail",
] as const;

const TRAVELER_FIELDS = [
  ["firstName", "contactFirstName"],
  ["lastName", "contactLastName"],
  ["phone", "contactPhone"],
] as const;

export type PassengerErrorPath<List extends string> =
  | (typeof CONTACT_FIELDS)[number]
  | `${List}.${number}.${(typeof TRAVELER_FIELDS)[number][0]}`;

/** First invalid field in reading order, pointing at the visible input. */
export function firstPassengerError<List extends string>(
  formErrors: FieldErrors<ContactValues> & Partial<Record<List, unknown>>,
  list: List,
  sameAsContact: boolean
): PassengerErrorPath<List> | null {
  for (const key of CONTACT_FIELDS) {
    if (formErrors[key]?.message) return key;
  }

  const travelers = formErrors[list];
  if (!Array.isArray(travelers)) return null;

  for (let index = 0; index < travelers.length; index += 1) {
    const traveler = travelers[index] as FieldErrors<TravelerValues> | undefined;
    if (!traveler) continue;
    for (const [field, contactField] of TRAVELER_FIELDS) {
      if (!traveler[field]?.message) continue;
      return index === 0 && sameAsContact
        ? contactField
        : `${list}.${index}.${field}`;
    }
  }
  return null;
}

export function contactDefaults(
  customer: OnlineCustomerInput | null,
  user?: {
    name?: string | null;
    phoneNumber?: string | null;
    email?: string | null;
  } | null
) {
  const nameParts = (user?.name ?? "").trim().split(" ");
  return {
    contactFirstName: customer?.firstName || nameParts[0] || "",
    contactLastName: customer?.lastName || nameParts.slice(1).join(" ") || "",
    contactPhone: customer?.phone || user?.phoneNumber || "",
    contactEmail: realEmail(customer?.email) || realEmail(user?.email),
  };
}

export function travelerDefaults(
  draft: PassengerDraft | undefined,
  leadContact?: ContactValues,
  current?: TravelerValues
): TravelerValues {
  return {
    firstName:
      draft?.firstName ?? current?.firstName ?? leadContact?.contactFirstName ?? "",
    lastName:
      draft?.lastName ?? current?.lastName ?? leadContact?.contactLastName ?? "",
    phone: draft?.phone ?? current?.phone ?? leadContact?.contactPhone ?? "",
    gender:
      (draft?.gender as TravelerValues["gender"]) ?? current?.gender ?? "",
    idDocType:
      (draft?.idDocType as TravelerValues["idDocType"]) ??
      current?.idDocType ??
      "",
    idDocNumber: draft?.idDocNumber ?? current?.idDocNumber ?? "",
    luggageCount: draft?.luggageCount ?? current?.luggageCount ?? 0,
  };
}

export function withContactIdentity<T extends TravelerValues>(
  traveler: T,
  contact: ContactValues
): T {
  return {
    ...traveler,
    firstName: contact.contactFirstName,
    lastName: contact.contactLastName,
    phone: contact.contactPhone,
  };
}

export function customerFromContact(
  contact: ContactValues,
  locale: string
): OnlineCustomerInput {
  return {
    firstName: contact.contactFirstName.trim(),
    lastName: contact.contactLastName.trim(),
    phone: normalizePhone(contact.contactPhone),
    email: contact.contactEmail?.trim() || undefined,
    preferredLanguage: locale.startsWith("fr") ? "fr" : "en",
  };
}

export function draftFromTraveler(
  traveler: TravelerValues,
  seatNumber: string
): PassengerDraft {
  return {
    seatNumber,
    firstName: traveler.firstName.trim(),
    lastName: traveler.lastName.trim(),
    phone: normalizePhone(traveler.phone),
    gender: traveler.gender || undefined,
    idDocType: traveler.idDocType || undefined,
    idDocNumber: traveler.idDocNumber?.trim() || undefined,
    luggageCount: Number.isFinite(traveler.luggageCount)
      ? traveler.luggageCount
      : 0,
  };
}

export function isTravelerFilled(
  traveler: TravelerValues | undefined
): traveler is TravelerValues {
  return Boolean(
    traveler &&
      traveler.firstName.trim().length >= 2 &&
      traveler.lastName.trim().length >= 2 &&
      isValidPhone(traveler.phone)
  );
}
