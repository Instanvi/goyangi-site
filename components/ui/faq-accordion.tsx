"use client";

import {
  Accordion as AccordionRoot,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export interface AccordionItemData {
  title: string;
  content: string | React.ReactNode;
  defaultOpen?: boolean;
}

interface FaqAccordionProps {
  items: AccordionItemData[];
  type?: "single" | "multiple";
}

/**
 * Convenience wrapper around the shadcn/Radix Accordion for FAQ-style item lists.
 */
export function Accordion({ items, type = "single" }: FaqAccordionProps) {
  const defaultValue = items
    .map((item, index) => (item.defaultOpen ? `item-${index}` : null))
    .filter(Boolean) as string[];

  if (type === "multiple") {
    return (
      <AccordionRoot
        type="multiple"
        defaultValue={defaultValue}
        className="overflow-hidden rounded-md border border-border bg-card"
      >
        {items.map((item, index) => (
          <AccordionItem key={index} value={`item-${index}`}>
            <AccordionTrigger>{item.title}</AccordionTrigger>
            <AccordionContent>
              {typeof item.content === "string" ? (
                <p className="leading-relaxed">{item.content}</p>
              ) : (
                item.content
              )}
            </AccordionContent>
          </AccordionItem>
        ))}
      </AccordionRoot>
    );
  }

  return (
    <AccordionRoot
      type="single"
      collapsible
      defaultValue={defaultValue[0]}
      className="overflow-hidden rounded-md border border-border bg-card"
    >
      {items.map((item, index) => (
        <AccordionItem key={index} value={`item-${index}`}>
          <AccordionTrigger>{item.title}</AccordionTrigger>
          <AccordionContent>
            {typeof item.content === "string" ? (
              <p className="leading-relaxed">{item.content}</p>
            ) : (
              item.content
            )}
          </AccordionContent>
        </AccordionItem>
      ))}
    </AccordionRoot>
  );
}

export { AccordionItem, AccordionTrigger, AccordionContent };
