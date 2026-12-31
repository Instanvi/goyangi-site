"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, X } from "@phosphor-icons/react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatDate, formatTime } from "@/lib/utils";
import {
  errorStatus,
  useConversation,
  useMarkRead,
  useMessages,
  useSendMessage,
  useStartChat,
} from "../hooks/use-support";
import { useOutbox } from "../store";
import type { OutgoingMessage, SupportConversation, SupportImage, SupportMessage } from "../types";
import { ChatComposer } from "./chat-composer";
import { TicketCard } from "./ticket-card";

const NONE: OutgoingMessage[] = [];

export function ChatRoom({ id, live }: { id: string; live: boolean }) {
  const t = useTranslations("support");
  const locale = useLocale();
  const { data: conversation, error, isPending, refetch } = useConversation(id);

  if (isPending) return <LoadingMessages />;
  if (!conversation) {
    const missing = errorStatus(error) === 404;
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground">
        <p>{missing ? t("chatNotFound") : t("loadFailed")}</p>
        {missing ? (
          <Link
            href={`/${locale}/help/chat`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {t("allChats")}
          </Link>
        ) : (
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            {t("tryAgain")}
          </Button>
        )}
      </div>
    );
  }
  return <Room conversation={conversation} live={live} />;
}

function Room({ conversation, live }: { conversation: SupportConversation; live: boolean }) {
  const t = useTranslations("support");
  const locale = useLocale();
  const initialText = useSearchParams().get("ref") ?? "";
  const send = useSendMessage(conversation.id);
  const startChat = useStartChat();
  const { recipient, availability } = conversation;

  const hours = availability.online
    ? t("online")
    : availability.nextOpenAt
      ? t("backAt", {
          date: formatDate(availability.nextOpenAt, locale),
          time: formatTime(availability.nextOpenAt, locale),
        })
      : t("offline");

  return (
    <>
      <header className="flex items-center gap-2 border-b border-border px-3 py-2.5">
        <Link
          href={`/${locale}/help/chat`}
          aria-label={t("allChats")}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted md:hidden"
        >
          <ArrowLeft size={20} />
        </Link>
        <div className="min-w-0">
          <h2 className="truncate font-heading text-base font-medium">
            {recipient.type === "goyanki"
              ? t("goyankiSupport")
              : [recipient.name, recipient.branchName].filter(Boolean).join(" · ")}
          </h2>
          {conversation.canSend ? <p className="text-xs text-muted-foreground">{hours}</p> : null}
        </div>
      </header>

      <Thread conversation={conversation} live={live} onRetry={send} />

      {conversation.canSend ? (
        <ChatComposer
          conversation={conversation}
          initialText={initialText}
          onSend={(message) => {
            send(message);
            // So a reload does not put the sent reference back in the box.
            if (initialText) window.history.replaceState(null, "", window.location.pathname);
          }}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">{t("chatOff")}</p>
          <Button
            size="sm"
            loading={startChat.isPending}
            onClick={() => startChat.mutate({ recipient: "goyanki" })}
          >
            {t("chatWithGoyanki")}
          </Button>
        </div>
      )}
    </>
  );
}

function LoadingMessages() {
  const t = useTranslations("support");
  return (
    <div role="status" aria-label={t("loading")} className="flex-1 space-y-3 p-4">
      <Skeleton className="h-12 w-2/3 rounded-xl" />
      <Skeleton className="ml-auto h-12 w-1/2 rounded-xl" />
      <Skeleton className="h-12 w-3/5 rounded-xl" />
    </div>
  );
}

function Thread({
  conversation,
  live,
  onRetry,
}: {
  conversation: SupportConversation;
  live: boolean;
  onRetry: (message: OutgoingMessage) => void;
}) {
  const t = useTranslations("support");
  const { id } = conversation;
  const { data, isPending, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = useMessages(id, live);
  const { mutate: markRead } = useMarkRead(id);
  const outbox = useOutbox((s) => s.byChat[id] ?? NONE);
  const removeUnsent = useOutbox((s) => s.remove);
  const [openImage, setOpenImage] = useState<SupportImage | null>(null);

  const messages = useMemo(
    () => (data ? [...data.pages].reverse().flatMap((page) => page.messages) : []),
    [data],
  );
  // The live copy of a message can arrive before the reply to its request.
  const unsent = outbox.filter((m) => !messages.some((s) => s.clientMessageId === m.clientMessageId));
  const firstSeq = messages[0]?.seq ?? 0;
  const lastSeq = messages.at(-1)?.seq ?? 0;
  const unsentCount = unsent.length;

  // Stay at the newest message, and keep the place when older ones are added above.
  const scroller = useRef<HTMLDivElement>(null);
  const seen = useRef({ first: 0, last: 0, unsent: 0, height: 0 });
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const before = seen.current;
    const nearEnd = before.height - el.scrollTop - el.clientHeight < 120;
    if (unsentCount > before.unsent || (lastSeq !== before.last && (before.last === 0 || nearEnd))) {
      el.scrollTop = el.scrollHeight;
    } else if (firstSeq < before.first) {
      el.scrollTop += el.scrollHeight - before.height;
    }
    seen.current = { first: firstSeq, last: lastSeq, unsent: unsentCount, height: el.scrollHeight };
  }, [firstSeq, lastSeq, unsentCount]);

  const marked = useRef(conversation.readSeq);
  useEffect(() => {
    const mark = () => {
      if (document.visibilityState !== "visible" || lastSeq <= marked.current) return;
      marked.current = lastSeq;
      markRead(lastSeq);
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [lastSeq, markRead]);

  if (isPending) return <LoadingMessages />;
  if (!data) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-sm text-muted-foreground">
        {t("loadFailed")}
        <Button variant="outline" size="sm" onClick={() => void refetch()}>
          {t("tryAgain")}
        </Button>
      </div>
    );
  }

  return (
    <>
      <div
        ref={scroller}
        role="log"
        aria-label={t("messages")}
        tabIndex={0}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
      >
        {hasNextPage ? (
          <div className="text-center">
            <Button
              variant="ghost"
              size="sm"
              loading={isFetchingNextPage}
              onClick={() => void fetchNextPage()}
            >
              {t("olderMessages")}
            </Button>
          </div>
        ) : null}
        {messages.length === 0 && unsentCount === 0 ? (
          <p className="mx-auto max-w-sm py-8 text-center text-sm text-muted-foreground">{t("emptyChat")}</p>
        ) : null}
        {messages.map((message) => (
          <MessageItem
            key={message.id}
            message={message}
            recipient={conversation.recipient}
            onOpenImage={setOpenImage}
          />
        ))}
        {unsent.map((message) => (
          <div key={message.clientMessageId} className="flex flex-col items-end gap-1">
            {message.body ? <Bubble mine>{message.body}</Bubble> : null}
            <Photos images={message.images} onOpen={setOpenImage} />
            {message.error ? (
              <p role="alert" className="text-right text-xs text-red-600 dark:text-red-400">
                {t("notSent")} {message.error}{" "}
                <button
                  type="button"
                  onClick={() => onRetry(message)}
                  className="p-1 font-medium underline underline-offset-2"
                >
                  {t("tryAgain")}
                </button>
                <button
                  type="button"
                  onClick={() => removeUnsent(id, message.clientMessageId)}
                  className="p-1 font-medium underline underline-offset-2"
                >
                  {t("deleteUnsent")}
                </button>
              </p>
            ) : (
              <span className="text-xs text-muted-foreground">{t("sending")}</span>
            )}
          </div>
        ))}
      </div>
      {openImage ? <PhotoViewer image={openImage} onClose={() => setOpenImage(null)} /> : null}
    </>
  );
}

/** Plain text only: no HTML, no Markdown and no links. */
function Bubble({ mine, children }: { mine?: boolean; children: string }) {
  return (
    <p
      className={cn(
        "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm [overflow-wrap:anywhere]",
        mine ? "bg-primary-600 text-white" : "bg-muted text-foreground",
      )}
    >
      {children}
    </p>
  );
}

function Photos({ images, onOpen }: { images: SupportImage[]; onOpen: (image: SupportImage) => void }) {
  const t = useTranslations("support");
  if (images.length === 0) return null;
  return (
    <div className="flex max-w-[85%] flex-wrap gap-2">
      {images.map((image) => (
        <button
          key={image.id}
          type="button"
          onClick={() => onOpen(image)}
          className="overflow-hidden rounded-xl border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- private, short-lived link */}
          <img src={image.thumbUrl} alt={t("openPhoto")} className="size-36 object-cover" />
        </button>
      ))}
    </div>
  );
}

function MessageItem({
  message,
  recipient,
  onOpenImage,
}: {
  message: SupportMessage;
  recipient: SupportConversation["recipient"];
  onOpenImage: (image: SupportImage) => void;
}) {
  const t = useTranslations("support");
  const locale = useLocale();
  const when = `${formatDate(message.createdAt, locale)}, ${formatTime(message.createdAt, locale)}`;

  if (message.kind === "system") {
    const key = `system.${message.systemEvent}`;
    if (!t.has(key)) return null;
    return (
      <p className="text-center text-xs text-muted-foreground">
        {t(key)} · {when}
      </p>
    );
  }

  const mine = message.sender === "passenger";
  const team =
    message.sender === "goyanki" ? t("goyankiSupport") : (recipient.branchName ?? recipient.name ?? "");
  const author = mine ? "" : [message.senderName, team].filter(Boolean).join(" · ");
  return (
    <div className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start")}>
      <span className="text-xs text-muted-foreground">{author ? `${author} · ${when}` : when}</span>
      {message.body ? <Bubble mine={mine}>{message.body}</Bubble> : null}
      <Photos images={message.images} onOpen={onOpenImage} />
      {message.previews.map((preview) => (
        <TicketCard key={preview.code} preview={preview} recipient={recipient} />
      ))}
    </div>
  );
}

function PhotoViewer({ image, onClose }: { image: SupportImage; onClose: () => void }) {
  const t = useTranslations("support");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal(); // the browser handles focus and Escape
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={t("photo")}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto max-h-[95dvh] max-w-[95vw] rounded-xl bg-card p-2 backdrop:bg-black/70"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- private, short-lived link */}
      <img
        src={image.url}
        alt={t("photo")}
        width={image.width}
        height={image.height}
        className="h-auto max-h-[88dvh] w-auto max-w-full object-contain"
      />
      <button
        type="button"
        aria-label={t("closePhoto")}
        onClick={onClose}
        className="absolute right-3 top-3 flex size-10 items-center justify-center rounded-full bg-black/60 text-white"
      >
        <X size={18} weight="bold" />
      </button>
    </dialog>
  );
}
