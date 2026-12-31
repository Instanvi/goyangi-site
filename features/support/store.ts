"use client";

import { create } from "zustand";
import type { OutgoingMessage } from "./types";

interface OutboxState {
  /** Unsent messages by conversation. In memory only, so nothing stays after a reload. */
  byChat: Record<string, OutgoingMessage[]>;
  put: (chatId: string, message: OutgoingMessage) => void;
  remove: (chatId: string, clientMessageId: string) => void;
}

/** Outside the chat page, so changing chats does not lose a message that failed. */
export const useOutbox = create<OutboxState>()((set) => ({
  byChat: {},
  put: (chatId, message) =>
    set(({ byChat }) => {
      const list = byChat[chatId] ?? [];
      const known = list.some((m) => m.clientMessageId === message.clientMessageId);
      return {
        byChat: {
          ...byChat,
          [chatId]: known
            ? list.map((m) => (m.clientMessageId === message.clientMessageId ? message : m))
            : [...list, message],
        },
      };
    }),
  remove: (chatId, clientMessageId) =>
    set(({ byChat }) => ({
      byChat: {
        ...byChat,
        [chatId]: (byChat[chatId] ?? []).filter((m) => m.clientMessageId !== clientMessageId),
      },
    })),
}));
