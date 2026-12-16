/** Customer of a chat; a chat without one belongs to a guest (a browser with a `chat_token`). */
export interface ChatCustomer {
  id: number;
  fullName: string;
  phone: string;
}

export interface ChatMessage {
  id: number;
  chatId: number;
  text: string;
  image: string | null;
  /** true — written by an operator, false — by the customer */
  isAnswer: boolean;
  /** the other side has seen it: the customer an answer, an operator a question */
  isRead: boolean;
  /** null — not read yet, or read before the API kept the time */
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Chat {
  id: number;
  customer: ChatCustomer | null;
  lastMessage: Pick<
    ChatMessage,
    "id" | "text" | "image" | "isAnswer" | "isRead" | "createdAt"
  > | null;
  messagesCount: number;
  /** the customer's messages no operator has read */
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatStats {
  total: number;
  /** the last message is the customer's */
  unanswered: number;
  guests: number;
  /** chats with an unread message of the customer */
  unread: number;
  unreadMessages: number;
}

/** What the list shows: everything, the unread chats, the ones waiting for an answer, or the guests'. */
export type ChatFilter = "all" | "unread" | "unanswered" | "guests";

export interface ChatListParams {
  filter: ChatFilter;
  search?: string;
  /** only the chats of this customer */
  customer?: number;
  page: number;
  pageSize: number;
}

export interface ReplyInput {
  chatId: number;
  text: string;
  image?: File;
}
