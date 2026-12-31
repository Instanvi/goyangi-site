export type SupportSender = "passenger" | "agency" | "goyanki" | "system";

export interface SupportConversation {
  id: string;
  recipient: {
    type: "agency" | "goyanki";
    organizationId: string | null;
    locationId: string | null;
    name: string | null;
    branchName: string | null;
  };
  status: "open" | "closed";
  /** False when the agency has turned chat off. */
  canSend: boolean;
  goyankiJoined: boolean;
  lastSeq: number;
  readSeq: number;
  unreadCount: number;
  lastMessage: {
    sender: SupportSender;
    text: string | null;
    imageCount: number;
    createdAt: string;
  } | null;
  availability: { online: boolean; nextOpenAt: string | null };
}

export interface ConversationList {
  conversations: SupportConversation[];
  totalUnread: number;
}

export interface SupportImage {
  id: string;
  width: number;
  height: number;
  /** Signed links that stop working after 1 to 2 hours. */
  thumbUrl: string;
  url: string;
}

export interface PreviewTrip {
  tripId: string;
  organizationId: string;
  operatorName: string;
  locationId: string;
  branchName: string;
  bookingKind: string;
  bookingStatus: string;
  origin: string;
  destination: string;
  boarding: string | null;
  alighting: string | null;
  departureAt: string;
  tripStatus: string;
  seats: { ticketId: string; seatNumber: string; passengerName: string; status: string }[];
}

export interface TicketPreview {
  code: string;
  type: "booking" | "ticket" | "itinerary";
  access: "full" | "limited" | "unavailable";
  reference: string | null;
  trips: PreviewTrip[];
}

export interface SupportMessage {
  id: string;
  /** Position in the conversation. Order by this, never by time. */
  seq: number;
  clientMessageId: string | null;
  kind: "text" | "system";
  sender: SupportSender;
  senderName: string | null;
  body: string;
  systemEvent: string | null;
  images: SupportImage[];
  previews: TicketPreview[];
  createdAt: string;
}

export interface MessagePage {
  messages: SupportMessage[];
  hasMore: boolean;
}

export type StartChatPayload =
  | { recipient: "goyanki" }
  | { recipient: "agency"; code: string; tripId?: string }
  | { recipient: "agency"; locationId: string };

/** An agency that answers in chat. */
export interface ChatAgency {
  id: string;
  name: string;
  slug: string | null;
  logo: string | null;
  branches: {
    id: string;
    name: string;
    city: string;
    availability: { online: boolean; nextOpenAt: string | null };
  }[];
}

export interface StartChatResult {
  conversation: SupportConversation;
  redirectedToGoyanki: boolean;
}

/** A message this browser has not saved yet. */
export interface OutgoingMessage {
  /** The same on every retry, so core stores the message once. */
  clientMessageId: string;
  body: string;
  images: SupportImage[];
  /** Set when sending failed: the text to show. */
  error?: string;
}
