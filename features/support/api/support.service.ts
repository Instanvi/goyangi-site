import { coreApi } from "@/lib/client-api";
import type { ApiSuccessResponse } from "@/lib/types";
import type {
  ChatAgency,
  ConversationList,
  MessagePage,
  OutgoingMessage,
  StartChatPayload,
  StartChatResult,
  SupportConversation,
  SupportImage,
  SupportMessage,
  TicketPreview,
} from "../types";

const BASE = "/account/support";
const chat = (id: string) => `${BASE}/conversations/${encodeURIComponent(id)}`;

async function get<T>(url: string, params?: object): Promise<T> {
  const { data } = await coreApi.get<ApiSuccessResponse<T>>(url, { params });
  return data.data;
}

async function post<T>(url: string, body: object): Promise<T> {
  const { data } = await coreApi.post<ApiSuccessResponse<T>>(url, body);
  return data.data;
}

export const supportService = {
  list: () => get<ConversationList>(`${BASE}/conversations`),

  agencies: () => get<ChatAgency[]>(`${BASE}/agencies`),

  get: (id: string) => get<SupportConversation>(chat(id)),

  /** Safe to repeat: returns the existing chat when there is one. */
  start: (payload: StartChatPayload) => post<StartChatResult>(`${BASE}/conversations`, payload),

  messages: (id: string, before?: number) =>
    get<MessagePage>(`${chat(id)}/messages`, { before, limit: 30 }),

  send: (id: string, message: OutgoingMessage) =>
    post<SupportMessage>(`${chat(id)}/messages`, {
      clientMessageId: message.clientMessageId,
      body: message.body,
      imageIds: message.images.map((image) => image.id),
      source: "web",
    }),

  async uploadImage(id: string, photo: Blob): Promise<SupportImage> {
    const form = new FormData();
    form.append("image", photo, "photo.jpg");
    const { data } = await coreApi.post<ApiSuccessResponse<SupportImage>>(`${chat(id)}/images`, form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 90_000, // photos on a slow mobile network
    });
    return data.data;
  },

  markRead: (id: string, seq: number) => post<{ ok: boolean }>(`${chat(id)}/read`, { seq }),

  preview: (code: string) => get<TicketPreview>(`${BASE}/ticket-preview`, { code }),
};
