import { z } from "zod";
import {
  contactSchema,
  travelerDefaults,
  travelerSchema,
  type ContactValues,
} from "@/features/bookings/lib/passenger-form";
import type { PassengerDraft } from "@/features/bookings/store";

const passengerEntrySchema = travelerSchema.extend({
  seatNumber: z.string().min(1),
  ticketCategoryId: z.string().optional(),
});

export const passengersSchema = contactSchema.extend({
  passengers: z.array(passengerEntrySchema).min(1),
  notes: z.string().max(300).optional(),
});

export type PassengersFormValues = z.infer<typeof passengersSchema>;
export type PassengerEntryValues = z.infer<typeof passengerEntrySchema>;

export function passengerEntryDefaults({
  seatNumber,
  draft,
  leadContact,
  current,
  defaultTicketCategoryId = "",
}: {
  seatNumber: string;
  draft?: PassengerDraft;
  leadContact?: ContactValues;
  current?: PassengerEntryValues;
  defaultTicketCategoryId?: string;
}): PassengerEntryValues {
  return {
    seatNumber,
    ...travelerDefaults(draft, leadContact, current),
    ticketCategoryId:
      draft?.ticketCategoryId ??
      current?.ticketCategoryId ??
      defaultTicketCategoryId,
  };
}
