"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ChatCircleDots, Headset, Plus } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatDate, formatTime } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { errorStatus, useConversations, useSupportLive } from "../hooks/use-support";
import type { SupportConversation } from "../types";
import { ChatAvatar } from "./bubble";
import { ChatRoom } from "./chat-room";
import { NewChat } from "./new-chat";

/** The chat list, with a chat or the "New chat" form beside it. Phones show one at a time. */
export function ChatView({ chatId }: { chatId?: string }) {
  const t = useTranslations("support");
  const locale = useLocale();
  const searchParams = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);
  const live = useSupportLive();
  const { data, error, isPending, refetch } = useConversations();

  // The session ended elsewhere: ask to sign in again, on this same page.
  const sessionEnded = errorStatus(error) === 401;
  useEffect(() => {
    if (sessionEnded) clearSession();
  }, [sessionEnded, clearSession]);

  if (!user) return <SignIn />;

  const chats = data?.conversations ?? [];
  const ref = chatId ? "" : (searchParams.get("ref") ?? "").trim().toUpperCase();
  const isNew = !chatId && (Boolean(ref) || searchParams.has("new") || (Boolean(data) && chats.length === 0));
  const showPane = Boolean(chatId) || isNew;

  return (
    <main className="mx-auto w-full max-w-6xl md:px-6 md:py-6 lg:px-8">
      <h1 className="sr-only">{t("title")}</h1>
      <div className="flex h-[calc(100dvh-7.5rem)] min-h-[26rem] overflow-hidden border-border bg-card md:h-[calc(100dvh-7rem)] md:rounded-2xl md:border">
        <section
          aria-label={t("allChats")}
          className={cn(
            "w-full flex-col border-border md:flex md:w-96 md:shrink-0 md:border-r",
            showPane ? "hidden" : "flex",
          )}
        >
          <div className="flex min-h-14 items-center justify-between gap-2 bg-primary-600 px-4 py-2 text-white dark:bg-primary-800">
            <h2 className="font-heading text-base font-medium text-white">{t("title")}</h2>
            <Link href={`/${locale}/help/chat?new=1`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-sm font-medium hover:bg-white/25">
              <Plus size={16} weight="bold" aria-hidden="true" />
              {t("newChat")}
            </Link>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {isPending ? (
              <div role="status" aria-label={t("loading")} className="space-y-2 p-3">
                <Skeleton className="h-16 w-full rounded-lg" />
                <Skeleton className="h-16 w-full rounded-lg" />
              </div>
            ) : null}
            {error && !data ? (
              <div className="space-y-3 p-4 text-sm text-muted-foreground">
                <p>{t("errors.generic")}</p>
                <Button variant="outline" size="sm" onClick={() => void refetch()}>
                  {t("tryAgain")}
                </Button>
              </div>
            ) : null}
            <ul className="divide-y divide-border">
              {chats.map((chat) => (
                <ChatRow key={chat.id} chat={chat} active={chat.id === chatId} />
              ))}
            </ul>
          </div>
        </section>

        <section className={cn("min-w-0 flex-1 flex-col md:flex", showPane ? "flex" : "hidden")}>
          {chatId ? (
            <ChatRoom key={chatId} id={chatId} live={live} />
          ) : isNew ? (
            <>
              {chats.length > 0 ? (
                <Link
                  href={`/${locale}/help/chat`}
                  className="px-4 pt-4 text-sm font-medium text-primary-600 underline-offset-4 hover:underline md:hidden"
                >
                  {t("allChats")}
                </Link>
              ) : null}
              <NewChat key={ref} initialRef={ref} />
            </>
          ) : (
            <div className="chat-wallpaper flex flex-1 items-center justify-center p-6">
              <p className="rounded-full bg-card px-4 py-2 text-sm text-muted-foreground">{t("chooseChat")}</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function ChatRow({ chat, active }: { chat: SupportConversation; active: boolean }) {
  const t = useTranslations("support");
  const locale = useLocale();
  const { recipient, lastMessage, unreadCount } = chat;
  const text = lastMessage
    ? (lastMessage.text ?? (lastMessage.imageCount ? t("photos", { count: lastMessage.imageCount }) : ""))
    : "";
  return (
    <li>
      <Link
        href={`/${locale}/help/chat/${chat.id}`}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none",
          active && "bg-muted",
        )}
      >
        <ChatAvatar
          name={recipient.type === "goyanki" ? null : recipient.name}
          icon={<Headset size={24} />}
          className="size-12"
        />
        <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {recipient.type === "goyanki" ? t("goyankiSupport") : recipient.name}
          </span>
          {lastMessage ? (
            <span className={cn("shrink-0 text-xs", unreadCount ? "font-medium text-primary-600 dark:text-primary-300" : "text-muted-foreground")}>
              {new Date(lastMessage.createdAt).toDateString() === new Date().toDateString()
                ? formatTime(lastMessage.createdAt, locale)
                : formatDate(lastMessage.createdAt, locale, { day: "numeric", month: "short" })}
            </span>
          ) : null}
        </span>
        {recipient.branchName ? (
          <span className="block truncate text-xs text-muted-foreground">{recipient.branchName}</span>
        ) : null}
        <span className="mt-0.5 flex items-center justify-between gap-2">
          <span
            className={cn(
              "truncate text-sm",
              unreadCount ? "font-medium text-foreground" : "text-muted-foreground",
            )}
          >
            {text && lastMessage?.sender === "passenger" ? `${t("you")} ${text}` : text}
          </span>
          {unreadCount ? (
            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary-600 px-1.5 text-xs font-medium tabular-nums text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
              <span className="sr-only"> {t("unread")}</span>
            </span>
          ) : null}
        </span>
        </span>
      </Link>
    </li>
  );
}

function SignIn() {
  const t = useTranslations("support");
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  return (
    <main className="mx-auto flex min-h-[60dvh] w-full max-w-md flex-col items-center justify-center gap-3 px-4 py-10 text-center">
      <ChatCircleDots size={40} weight="fill" aria-hidden="true" className="text-primary-600" />
      <h1 className="font-heading text-2xl font-medium">{t("signInTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("signInDesc")}</p>
      <Button fullWidth onClick={openAuthModal}>
        {t("signIn")}
      </Button>
    </main>
  );
}
