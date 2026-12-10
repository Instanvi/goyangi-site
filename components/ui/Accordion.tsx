"use client";

import { useState } from "react";
import { CaretDown } from "@phosphor-icons/react/dist/ssr";

interface AccordionItemProps {
  title: string;
  content: string | React.ReactNode;
  defaultOpen?: boolean;
}

export function AccordionItem({ title, content, defaultOpen = false }: AccordionItemProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-4 p-5 text-left transition-colors"
        aria-expanded={isOpen}
      >
        <h3 className="font-heading text-base font-bold text-foreground sm:text-lg">
          {title}
        </h3>
        <CaretDown
          size={20}
          weight="bold"
          className={`flex-shrink-0 text-primary-500 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      <div
        className={`overflow-hidden transition-all duration-200 ${
          isOpen ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="border-t border-border px-5 pb-5 pt-4">
          {typeof content === "string" ? (
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {content}
            </p>
          ) : (
            content
          )}
        </div>
      </div>
    </div>
  );
}

interface AccordionProps {
  items: AccordionItemProps[];
}

export function Accordion({ items }: AccordionProps) {
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <AccordionItem key={index} {...item} />
      ))}
    </div>
  );
}
