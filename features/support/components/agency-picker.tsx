"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CaretRight } from "@phosphor-icons/react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useChatAgencies } from "../hooks/use-support";

/** Choose an agency, then one of its branches. */
export function AgencyPicker({ onPick }: { onPick: (locationId: string) => void }) {
  const t = useTranslations("support");
  const { data: agencies, isPending, isError } = useChatAgencies();
  const [chosen, setChosen] = useState("");
  const agency = agencies?.find((a) => a.id === chosen);

  return (
    <section className="space-y-3">
      <h3 id="chat-agency" className="text-sm font-medium">
        {t("chooseAgency")}
      </h3>
      {isPending ? (
        <Skeleton className="h-11 w-full rounded-lg" />
      ) : isError || agencies.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t(isError ? "agenciesFailed" : "noAgencies")}</p>
      ) : (
        <Select value={chosen} onValueChange={setChosen}>
          <SelectTrigger aria-labelledby="chat-agency" className="h-11 w-full">
            <SelectValue placeholder={t("agencyPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {agencies.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {agency ? (
        <ul className="space-y-2" aria-label={t("chooseBranch")}>
          {agency.branches.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                onClick={() => onPick(b.id)}
                className="flex min-h-[52px] w-full items-center gap-3 rounded-lg border border-border px-3 py-2 text-left text-sm transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-foreground">{b.name}</span>
                  <span className="block text-muted-foreground">
                    {b.city} · {t(b.availability.online ? "branchOpen" : "branchClosed")}
                  </span>
                </span>
                <CaretRight size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
