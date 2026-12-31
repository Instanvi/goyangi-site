"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { useConversations } from "../hooks/use-support";

/** Marks the Help link while a reply waits. Shows nothing to signed-out visitors. */
export function SupportUnreadDot({ className }: { className?: string }) {
  const t = useTranslations("support");
  const { data } = useConversations();
  if (!data?.totalUnread) return null;
  return (
    <span className={cn("size-2 rounded-full bg-amber-500 ring-2 ring-background", className)}>
      <span className="sr-only">
        {data.totalUnread} {t("unread")}
      </span>
    </span>
  );
}
