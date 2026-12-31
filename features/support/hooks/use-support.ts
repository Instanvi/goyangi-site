"use client";

import { useCallback, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { CORE_URL } from "@/lib/client-api";
import { useAuthStore } from "@/store/auth";
import { supportService } from "../api/support.service";
import { isCertainlyOurs } from "../lib/refs";
import { useOutbox } from "../store";
import type {
  MessagePage,
  OutgoingMessage,
  StartChatPayload,
  StartChatResult,
  SupportConversation,
  SupportMessage,
} from "../types";

/** How often to check for replies with and without the live connection. */
const POLL_LIVE_MS = 60_000;
const POLL_OFFLINE_MS = 15_000;

/** The user id is part of every key: the next person to sign in never sees these chats. */
const keys = {
  all: (userId?: string) => ["support", userId] as const,
  list: (userId?: string) => ["support", userId, "list"] as const,
  chat: (userId: string | undefined, id: string) => ["support", userId, "chat", id] as const,
  messages: (userId: string | undefined, id: string) => ["support", userId, "messages", id] as const,
};

const useUserId = () => useAuthStore((s) => s.user?.id);

export function errorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}

export function errorReason(error: unknown): string | undefined {
  return isAxiosError<{ reason?: string }>(error) ? error.response?.data?.reason : undefined;
}

/** Error text in the page language when core gives a known reason. */
export function useErrorText() {
  const t = useTranslations("support.errors");
  return useCallback(
    (error: unknown) => {
      const reason = errorReason(error) ?? (errorStatus(error) === 413 ? "image_too_large" : undefined);
      return reason && t.has(reason) ? t(reason) : t("generic");
    },
    [t],
  );
}

/** A refusal will not change by itself; a lost connection or a server fault may. */
const retry = (failures: number, error: unknown) => {
  const status = errorStatus(error);
  return failures < 2 && (status === undefined || status >= 500);
};

export function useConversations(pollMs = POLL_LIVE_MS) {
  const userId = useUserId();
  return useQuery({
    queryKey: keys.list(userId),
    queryFn: supportService.list,
    enabled: Boolean(userId),
    retry,
    // Stop asking after a refusal (signed out, or chat not available).
    refetchInterval: (q) => ((errorStatus(q.state.error) ?? 500) < 500 ? false : pollMs),
    refetchOnWindowFocus: true,
  });
}

/** Agencies and branches a passenger can write to without a ticket. */
export function useChatAgencies() {
  const userId = useUserId();
  return useQuery({
    queryKey: ["support", userId, "agencies"],
    queryFn: supportService.agencies,
    enabled: Boolean(userId),
    retry,
    staleTime: 5 * 60_000,
  });
}

export function useConversation(id: string) {
  const userId = useUserId();
  return useQuery({
    queryKey: keys.chat(userId, id),
    queryFn: () => supportService.get(id),
    enabled: Boolean(userId),
    retry,
    refetchInterval: (q) => (q.state.status === "error" ? false : POLL_LIVE_MS),
    refetchOnMount: "always",
  });
}

export function useMessages(id: string, live: boolean) {
  const userId = useUserId();
  return useInfiniteQuery({
    queryKey: keys.messages(userId, id),
    queryFn: ({ pageParam }) => supportService.messages(id, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => (last.hasMore ? last.messages[0]?.seq : undefined),
    enabled: Boolean(userId),
    retry,
    // Also renews the photo links, which expire.
    refetchInterval: live ? POLL_LIVE_MS : POLL_OFFLINE_MS,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });
}

/** Adds or replaces one message. Reloads when a message in between is missing. */
function saveMessage(
  queryClient: QueryClient,
  userId: string | undefined,
  id: string,
  message: SupportMessage,
) {
  const queryKey = keys.messages(userId, id);
  let missing = false;
  queryClient.setQueryData<InfiniteData<MessagePage, number | undefined>>(queryKey, (data) => {
    if (!data?.pages.length) return data;
    if (data.pages.some((p) => p.messages.some((m) => m.id === message.id))) {
      return {
        ...data,
        pages: data.pages.map((p) => ({
          ...p,
          messages: p.messages.map((m) => (m.id === message.id ? message : m)),
        })),
      };
    }
    const [newest, ...older] = data.pages;
    const lastSeq = newest.messages.at(-1)?.seq ?? 0;
    missing = message.seq !== lastSeq + 1;
    if (message.seq <= lastSeq) return data;
    return { ...data, pages: [{ ...newest, messages: [...newest.messages, message] }, ...older] };
  });
  if (missing) void queryClient.invalidateQueries({ queryKey });
}

/** Live replies for all of this person's chats. Returns whether the connection is up. */
export function useSupportLive(): boolean {
  const queryClient = useQueryClient();
  const userId = useUserId();
  const token = useAuthStore((s) => s.token);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    // Without a token (cookie-only session) the chat polls instead.
    if (!userId || !token) return;
    let stopped = false;
    let disconnect = () => {};
    void import("socket.io-client").then(({ io }) => {
      if (stopped) return;
      const socket = io(`${CORE_URL}/support`, {
        transports: ["websocket", "polling"],
        auth: { token },
      });
      socket.on("support:connected", () => {
        setConnected(true);
        // Whatever arrived while disconnected.
        void queryClient.invalidateQueries({ queryKey: keys.all(userId) });
      });
      socket.on("disconnect", () => setConnected(false));
      socket.on("support:message", (event: { conversationId: string; message: SupportMessage }) =>
        saveMessage(queryClient, userId, event.conversationId, event.message),
      );
      socket.on("support:conversation", (conversation: SupportConversation) => {
        queryClient.setQueryData(keys.chat(userId, conversation.id), conversation);
        void queryClient.invalidateQueries({ queryKey: keys.list(userId) });
      });
      disconnect = () => socket.disconnect();
    });
    return () => {
      stopped = true;
      disconnect();
      setConnected(false);
    };
  }, [userId, token, queryClient]);

  return connected;
}

/** Opens a chat page, with the reference waiting in the message box. */
export function useGoToChat() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("support");
  return useCallback(
    ({ conversation, redirectedToGoyanki }: StartChatResult, code?: string) => {
      if (redirectedToGoyanki) toast.info(t("redirected"), { id: "support-redirected" });
      const query = code ? `?ref=${encodeURIComponent(code)}` : "";
      router.replace(`/${locale}/help/chat/${conversation.id}${query}`);
    },
    [router, locale, t],
  );
}

/** For buttons that open another chat. */
export function useStartChat() {
  const goToChat = useGoToChat();
  const errorText = useErrorText();
  return useMutation({
    mutationFn: (payload: StartChatPayload) => supportService.start(payload),
    onSuccess: (result, payload) =>
      goToChat(result, "code" in payload ? payload.code : undefined),
    onError: (error) => toast.error(errorText(error)),
  });
}

/**
 * Opens the chat for `target` as soon as there is one. A query, not a mutation,
 * because "Get help" links do this on page load and repeating it is safe.
 */
export function useOpenChat(target: StartChatPayload | null) {
  const userId = useUserId();
  return useQuery({
    queryKey: ["support", userId, "open", target],
    queryFn: () => supportService.start(target!),
    enabled: Boolean(userId && target),
    retry,
    staleTime: Infinity,
    gcTime: 0,
  });
}

/** One card per code. A code that cannot be checked simply shows no card. */
export function useTicketPreviews(codes: string[]) {
  const userId = useUserId();
  const results = useQueries({
    queries: codes.map((code) => ({
      queryKey: ["support", userId, "preview", code],
      queryFn: () => supportService.preview(code),
      enabled: Boolean(userId),
      retry: false,
    })),
  });
  return results.flatMap(({ data }) =>
    data && (data.trips.length > 0 || isCertainlyOurs(data.code)) ? [data] : [],
  );
}

export function useSendMessage(id: string) {
  const queryClient = useQueryClient();
  const userId = useUserId();
  const errorText = useErrorText();
  const { put, remove } = useOutbox.getState();
  const { mutate } = useMutation({
    mutationFn: (message: OutgoingMessage) => supportService.send(id, message),
    scope: { id: `support-send-${id}` }, // one at a time, so messages stay in order
    networkMode: "always", // offline: fail now and offer "Try again"
    onSuccess: (saved, message) => {
      saveMessage(queryClient, userId, id, saved);
      remove(id, message.clientMessageId);
      void queryClient.invalidateQueries({ queryKey: keys.list(userId) });
    },
    onError: (error, message) => {
      put(id, { ...message, error: errorText(error) });
      if (errorReason(error) === "agency_chat_off") {
        void queryClient.invalidateQueries({ queryKey: keys.chat(userId, id) });
      }
    },
  });
  return (message: OutgoingMessage) => {
    const sending = { ...message, error: undefined };
    put(id, sending);
    mutate(sending);
  };
}

export function useUploadImage(id: string) {
  return useMutation({ mutationFn: (photo: Blob) => supportService.uploadImage(id, photo) });
}

export function useMarkRead(id: string) {
  const queryClient = useQueryClient();
  const userId = useUserId();
  return useMutation({
    mutationFn: (seq: number) => supportService.markRead(id, seq),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.list(userId) }),
  });
}
