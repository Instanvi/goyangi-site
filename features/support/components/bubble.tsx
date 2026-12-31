import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Two letters for a round avatar. Phone numbers and emails get none. */
export function initials(name: string | null | undefined): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0 || /[\d@+]/.test(words[0])) return "";
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
}

export function ChatAvatar({
  name,
  icon,
  className,
}: {
  name?: string | null;
  /** Used for Goyanki, and when the name gives no letters. */
  icon: ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-100 text-sm font-medium",
        className,
      )}
    >
      {initials(name) || icon}
    </span>
  );
}

/** One message balloon. The first of a group has the tail and the sender's name. */
export function Bubble({
  mine,
  first,
  author,
  meta,
  children,
}: {
  mine: boolean;
  first: boolean;
  author?: string;
  meta: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex", mine ? "justify-end pl-10" : "justify-start pr-10", first ? "mt-2.5" : "mt-0.5")}>
      <div
        className={cn(
          "relative min-w-24 max-w-full rounded-[14px] px-2.5 pt-1.5 pb-1 text-sm shadow-[0_1px_1px_rgb(0_0_0/0.12)] sm:max-w-[34rem]",
          mine ? "bg-primary-100 text-foreground dark:bg-primary-900" : "bg-card text-foreground",
          first && (mine ? "rounded-tr-none" : "rounded-tl-none"),
        )}
      >
        {first && (
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-0 h-3 w-2 bg-inherit",
              mine ? "-right-2 [clip-path:polygon(0_0,100%_0,0_100%)]" : "-left-2 [clip-path:polygon(0_0,100%_0,100%_100%)]",
            )}
          />
        )}
        {first && author && <p className="mb-0.5 truncate text-xs font-medium text-primary-600 dark:text-primary-300">{author}</p>}
        {children}
        <p className="mt-0.5 flex items-center justify-end gap-1 text-[11px] leading-4 text-muted-foreground">{meta}</p>
      </div>
    </div>
  );
}

/** A small centred label: a day, or something that happened in the chat. */
export function ChatNote({ children }: { children: ReactNode }) {
  return (
    <p className="my-3 flex justify-center">
      <span className="rounded-full bg-card px-3 py-1 text-center text-xs text-muted-foreground shadow-[0_1px_1px_rgb(0_0_0/0.1)]">
        {children}
      </span>
    </p>
  );
}

export const bubbleText = "whitespace-pre-wrap break-words [overflow-wrap:anywhere]";
