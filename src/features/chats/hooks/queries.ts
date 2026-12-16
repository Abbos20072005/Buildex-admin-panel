import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import { session } from "@/shared/api";
import { env } from "@/shared/config/env";
import { chatsApi } from "../api/chats.api";
import type { ChatListParams, ReplyInput } from "../model/types";

const ALL = ["chats"] as const;

/** New messages do not come through the websocket: the panel asks again every few seconds. */
const LIST_POLL_MS = 15_000;
const THREAD_POLL_MS = 8_000;

/**
 * `ws/admin/chats/` says who has read what, so ✓ turns into ✓✓ at once. Events missed while the
 * socket was down are not sent again: the chats are asked again on every (re)connection.
 */
export function useReadEvents() {
  const queryClient = useQueryClient();
  useEffect(() => {
    let socket: WebSocket;
    let timer: number;
    let stopped = false;
    const refresh = () => void queryClient.invalidateQueries({ queryKey: ALL });
    const connect = () => {
      const base = (env.apiUrl || window.location.origin).replace(/^http/, "ws");
      const token = encodeURIComponent(session.accessToken ?? "");
      socket = new WebSocket(`${base}/ws/admin/chats/?token=${token}`);
      socket.onopen = refresh;
      socket.onmessage = (event) => {
        if (JSON.parse(event.data).type === "read") refresh();
      };
      socket.onclose = ({ code }) => {
        if (stopped) return;
        // 4001: the token expired; an ordinary request renews it before the next try
        const renewed = code === 4001 ? chatsApi.stats().catch(() => undefined) : undefined;
        void Promise.resolve(renewed).then(() => {
          if (!stopped) timer = window.setTimeout(connect, 5_000);
        });
      };
    };
    connect();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      socket.close();
    };
  }, [queryClient]);
}

export function useChatStatsQuery() {
  return useQuery({
    queryKey: [...ALL, "stats"],
    queryFn: () => chatsApi.stats(),
    refetchInterval: LIST_POLL_MS,
  });
}

/** How many chats one request brings; the next ones load while the list is scrolled. */
const LIST_PAGE_SIZE = 30;

/** The list without pages: scrolling to its end loads the next chats. */
export function useChatsQuery(params: Pick<ChatListParams, "filter" | "search">) {
  return useInfiniteQuery({
    queryKey: [...ALL, "list", params],
    queryFn: ({ pageParam }) =>
      chatsApi.list({ ...params, page: pageParam, pageSize: LIST_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) =>
      pages.reduce((count, page) => count + page.items.length, 0) < last.total
        ? pages.length + 1
        : undefined,
    placeholderData: keepPreviousData,
    refetchInterval: LIST_POLL_MS,
  });
}

/** The chats of one customer (a customer has one chat, so one page is enough). */
export function useCustomerChatsQuery(customerId: number) {
  return useQuery({
    queryKey: [...ALL, "customer", customerId],
    queryFn: () => chatsApi.list({ filter: "all", customer: customerId, page: 1, pageSize: 20 }),
  });
}

/** One chat by id: the opened chat may be on another page of the list, or filtered out of it. */
export function useChatQuery(id: number | null) {
  return useQuery({
    queryKey: [...ALL, "detail", id],
    queryFn: () => chatsApi.get(id as number),
    enabled: id !== null,
    refetchInterval: LIST_POLL_MS,
  });
}

export function useChatMessagesQuery(chatId: number | null) {
  return useQuery({
    queryKey: [...ALL, "messages", chatId],
    queryFn: () => chatsApi.messages(chatId as number),
    enabled: chatId !== null,
    refetchInterval: THREAD_POLL_MS,
  });
}

/** A new message changes the thread, the list order, the "unanswered" counters. */
function useRefresh() {
  const queryClient = useQueryClient();
  // returns the promise: a mutation waits for the reload before it counts as done
  return () => queryClient.invalidateQueries({ queryKey: ALL });
}

export function useMarkRead() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ chatId, lastId }: { chatId: number; lastId: number }) =>
      chatsApi.markRead(chatId, lastId),
    onSuccess: refresh,
  });
}

export function useReply() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (input: ReplyInput) => chatsApi.reply(input),
    onSuccess: refresh,
  });
}

export function useEditMessage() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, text }: { id: number; text: string }) => chatsApi.editMessage(id, text),
    onSuccess: refresh,
  });
}

export function useRemoveMessage() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: number) => chatsApi.removeMessage(id),
    onSuccess: refresh,
  });
}

export function useCreateChat() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (customerId: number) => chatsApi.create(customerId),
    onSuccess: refresh,
  });
}

export function useRemoveChat() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: number) => chatsApi.remove(id),
    onSuccess: refresh,
  });
}
