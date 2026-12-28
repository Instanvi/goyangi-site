"use client";

import { useTranslations } from "next-intl";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  PassengerIdentityFields,
  TicketCategoryField,
  type TicketCategoryOptions,
} from "@/features/bookings/components/passenger-fields";
import { isTravelerFilled } from "@/features/bookings/lib/passenger-form";
import type { PassengerEntryValues } from "@/features/bookings/lib/passengers-schema";

export function PassengerList({
  fields,
  passengers,
  sameAsContact,
  categories,
  openPanel,
  onOpenPanelChange,
}: {
  fields: Array<{ id: string; seatNumber: string }>;
  passengers: PassengerEntryValues[] | undefined;
  sameAsContact: boolean;
  categories: TicketCategoryOptions;
  openPanel: string | undefined;
  onOpenPanelChange: (panel: string) => void;
}) {
  const t = useTranslations("checkout");
  const showCategories = categories.categories.length > 1;
  const hasEditable = fields.length > (sameAsContact ? 1 : 0);

  if (fields.length <= 1 && !showCategories) return null;

  return (
    <section className="space-y-5 border-t border-border pt-6">
      {sameAsContact && showCategories ? (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-foreground">
            {t("seatYou", { seat: fields[0]?.seatNumber ?? "" })}
          </h2>
          <TicketCategoryField index={0} options={categories} />
        </div>
      ) : null}

      {hasEditable ? (
        <div className="space-y-4">
          <h2 className="text-sm font-medium text-foreground">
            {sameAsContact ? t("otherPassengers") : t("passengersHeading")}
          </h2>
          <Accordion
            type="single"
            collapsible
            value={openPanel}
            onValueChange={onOpenPanelChange}
            className="divide-y divide-border border-y border-border"
          >
            {fields.map((field, index) => {
              if (index === 0 && sameAsContact) return null;
              const passenger = passengers?.[index];
              const summary = isTravelerFilled(passenger)
                ? `${passenger.firstName.trim()} ${passenger.lastName.trim()}`
                : t("addDetails");

              return (
                <AccordionItem
                  key={field.id}
                  value={`pax-${index}`}
                  className="border-0"
                >
                  <AccordionTrigger className="px-0 hover:bg-transparent sm:px-0">
                    <span className="flex min-w-0 flex-1 items-center gap-2 text-left">
                      <span className="truncate font-medium text-foreground">
                        {t("seatPassenger", {
                          seat: field.seatNumber,
                          number: index + 1,
                        })}
                      </span>
                      <span className="truncate text-xs font-normal text-muted-foreground">
                        {summary}
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="px-0 text-foreground sm:px-0">
                    <div className="space-y-3 pb-2">
                      {showCategories ? (
                        <TicketCategoryField index={index} options={categories} />
                      ) : null}
                      <PassengerIdentityFields index={index} />
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </div>
      ) : null}
    </section>
  );
}
