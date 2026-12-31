"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Check, Clock, Headset, X } from "@phosphor-icons/react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatTime } from "@/lib/utils";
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
import { Bubble, bubbleText, ChatAvatar, ChatNote } from "./bubble";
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
      <header className="flex items-center gap-3 bg-primary-600 px-3 py-2 text-white dark:bg-primary-800">
        <Link
          href={`/${locale}/help/chat`}
          aria-label={t("allChats")}
          className="-mr-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-white/15 md:hidden"
        >
          <ArrowLeft size={20} />
        </Link>
        <ChatAvatar name={recipient.type === "goyanki" ? null : recipient.name} icon={<Headset size={22} />} className="size-10" />
        <div className="min-w-0">
          <h2 className="truncate font-heading text-base font-medium text-white">
            {recipient.type === "goyanki"
              ? t("goyankiSupport")
              : [recipient.name, recipient.branchName].filter(Boolean).join(" · ")}
          </h2>
          {conversation.canSend ? <p className="truncate text-xs text-white/85">{hours}</p> : null}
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
    <div role="status" aria-label={t("loading")} className="chat-wallpaper flex-1 space-y-3 p-4">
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
        className="chat-wallpaper min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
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
          <p className="mx-auto mt-4 max-w-sm rounded-[14px] bg-card px-4 py-3 text-center text-sm text-muted-foreground shadow-[0_1px_1px_rgb(0_0_0/0.1)]">
            {t("emptyChat")}
          </p>
        ) : null}
        {messages.map((message, i) => (
          <MessageItem
            key={message.id}
            message={message}
            previous={messages[i - 1]}
            recipient={conversation.recipient}
            onOpenImage={setOpenImage}
          />
        ))}
        {unsent.map((message, i) => (
          <div key={message.clientMessageId}>
            <Bubble
              mine
              first={i === 0 && messages.at(-1)?.sender !== "passenger"}
              meta={
                message.error ? null : (
                  <>
                    <span className="sr-only">{t("sending")}</span>
                    <Clock size={12} aria-hidden="true" />
                  </>
                )
              }
            >
              <Photos images={message.images} onOpen={setOpenImage} />
              {message.body ? <p className={bubbleText}>{message.body}</p> : null}
            </Bubble>
            {message.error ? (
              <p role="alert" className="ml-auto mt-1 w-fit max-w-full rounded-lg bg-card px-2 text-right text-xs text-red-600 dark:text-red-400">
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
            ) : null}
          </div>
        ))}
      </div>
      {openImage ? <PhotoViewer image={openImage} onClose={() => setOpenImage(null)} /> : null}
    </>
  );
}

function Photos({ images, onOpen }: { images: SupportImage[]; onOpen: (image: SupportImage) => void }) {
  const t = useTranslations("support");
  if (images.length === 0) return null;
  return (
    <div className="-mx-1 mb-1 flex flex-wrap gap-1">
      {images.map((image) => (
        <button
          key={image.id}
          type="button"
          onClick={() => onOpen(image)}
          className="overflow-hidden rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- private, short-lived link */}
          <img src={image.thumbUrl} alt={t("openPhoto")} className={images.length === 1 ? "h-52 w-60 max-w-full object-cover" : "size-32 object-cover"} />
        </button>
      ))}
    </div>
  );
}

const dayOf = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Africa/Douala" });

function useDayLabel() {
  const t = useTranslations("support");
  const locale = useLocale();
  return (iso: string) => {
    const day = dayOf(iso);
    if (day === dayOf(new Date().toISOString())) return t("today");
    if (day === dayOf(new Date(Date.now() - 24 * 3600_000).toISOString())) return t("yesterday");
    return formatDate(iso, locale, { day: "numeric", month: "long", year: "numeric" });
  };
}

/** Bodies are plain text only: no HTML, no Markdown and no links. */
function MessageItem({
  message,
  previous,
  recipient,
  onOpenImage,
}: {
  message: SupportMessage;
  previous?: SupportMessage;
  recipient: SupportConversation["recipient"];
  onOpenImage: (image: SupportImage) => void;
}) {
  const t = useTranslations("support");
  const locale = useLocale();
  const dayLabel = useDayLabel();
  const newDay = !previous || dayOf(previous.createdAt) !== dayOf(message.createdAt);
  const day = newDay ? <ChatNote>{dayLabel(message.createdAt)}</ChatNote> : null;
  const time = formatTime(message.createdAt, locale);

  if (message.kind === "system") {
    const key = `system.${message.systemEvent}`;
    return (
      <>
        {day}
        {t.has(key) ? <ChatNote>{t(key)}</ChatNote> : null}
      </>
    );
  }

  const mine = message.sender === "passenger";
  const team =
    message.sender === "goyanki" ? t("goyankiSupport") : (recipient.branchName ?? recipient.name ?? "");
  const first =
    newDay ||
    previous.kind === "system" ||
    previous.sender !== message.sender ||
    previous.senderName !== message.senderName;
  return (
    <>
      {day}
      <Bubble
        mine={mine}
        first={first}
        author={mine ? undefined : [message.senderName, team].filter(Boolean).join(" · ")}
        meta={
          <>
            {time}
            {mine ? (
              <>
                <span className="sr-only">{t("sent")}</span>
                <Check size={13} weight="bold" aria-hidden="true" className="text-primary-600 dark:text-primary-300" />
              </>
            ) : null}
          </>
        }
      >
        <Photos images={message.images} onOpen={onOpenImage} />
        {message.body ? <p className={bubbleText}>{message.body}</p> : null}
        {message.previews.length > 0 ? (
          <div className="mt-1.5 space-y-1.5">
            {message.previews.map((preview) => (
              <TicketCard key={preview.code} preview={preview} recipient={recipient} />
            ))}
          </div>
        ) : null}
      </Bubble>
    </>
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
