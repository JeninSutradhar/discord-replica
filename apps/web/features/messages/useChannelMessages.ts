"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { MessageDto } from "@/features/messages/serialize";
import { toUiMessages } from "@/features/messages/mapToUi";
import type { Message } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import type { MessageRow } from "@/types/database";

type MessagesPage = { data: MessageDto[] };

export type SendPayload = {
  content: string;
  attachment_media_ids?: string[];
};

async function fetchMessages(channelId: string, before?: string): Promise<MessagesPage> {
  const params = new URLSearchParams({ limit: "50" });
  if (before) params.set("before", before);
  const res = await fetch(`/api/v1/channels/${channelId}/messages?${params}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error?.message ?? "Failed to load messages");
  return { data: json.data as MessageDto[] };
}

function flatten(data: InfiniteData<MessagesPage> | undefined): MessageDto[] {
  if (!data) return [];
  return data.pages
    .slice()
    .reverse()
    .flatMap((p) => p.data);
}

export function useChannelMessages(channelId: string | undefined) {
  const queryClient = useQueryClient();
  const { replyTo, setReplyTo } = useDiscordApp();
  const queryKey = useMemo(() => ["messages", channelId] as const, [channelId]);
  const stickBottom = useRef(true);

  const query = useInfiniteQuery({
    queryKey,
    enabled: !!channelId,
    queryFn: ({ pageParam }) => fetchMessages(channelId!, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.data.length ? last.data[0]?.id : undefined),
  });

  const dtos = flatten(query.data);
  const messages: Message[] = useMemo(() => toUiMessages(dtos), [dtos]);

  useEffect(() => {
    const latest = dtos[dtos.length - 1];
    if (!channelId || !latest) return;
    void fetch(`/api/v1/channels/${channelId}/read`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message_id: latest.id }),
    });
  }, [channelId, dtos]);

  useEffect(() => {
    if (!channelId) return;
    const supabase = createClient();
    const filter = `channel_id=eq.${channelId}`;

    const applyRow = (row: MessageRow) => {
      if (row.deleted_at) {
        queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) => {
          if (!old) return old;
          return {
            ...old,
            pages: old.pages.map((p) => ({
              data: p.data.filter((m) => m.id !== row.id),
            })),
          };
        });
        return;
      }
      void queryClient.invalidateQueries({ queryKey });
    };

    const sub = supabase
      .channel(`lovable-messages:${channelId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages", filter },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const id = (payload.old as { id?: string }).id;
            if (!id) return;
            queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) => {
              if (!old) return old;
              return {
                ...old,
                pages: old.pages.map((p) => ({
                  data: p.data.filter((m) => m.id !== id),
                })),
              };
            });
            return;
          }
          applyRow(payload.new as MessageRow);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "message_reactions" },
        () => {
          void queryClient.invalidateQueries({ queryKey });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(sub);
    };
  }, [channelId, queryClient, queryKey]);

  const send = useMutation({
    mutationFn: async (payload: SendPayload) => {
      const res = await fetch(`/api/v1/channels/${channelId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: payload.content,
          attachment_media_ids: payload.attachment_media_ids ?? [],
          reply_to_id: replyTo?.messageId ?? null,
          nonce: crypto.randomUUID(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Send failed");
      return json.data as MessageDto;
    },
    onSuccess: () => {
      setReplyTo(null);
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const sendMessage = useCallback(
    (contentOrPayload: string | SendPayload) => {
      if (!channelId) return;
      const payload =
        typeof contentOrPayload === "string"
          ? { content: contentOrPayload }
          : contentOrPayload;
      if (!payload.content.trim() && !(payload.attachment_media_ids?.length)) return;
      stickBottom.current = true;
      send.mutate({
        content: payload.content.trim(),
        attachment_media_ids: payload.attachment_media_ids,
      });
    },
    [channelId, send],
  );

  const toggleReaction = useCallback(
    async (messageId: string, emoji: string, me: boolean) => {
      if (!channelId) return;
      const enc = encodeURIComponent(emoji);
      const url = `/api/v1/channels/${channelId}/messages/${messageId}/reactions/${enc}/@me`;
      const res = await fetch(url, {
        method: me ? "DELETE" : "PUT",
        headers: me ? undefined : { "Content-Type": "application/json" },
        body: me ? undefined : "{}",
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message ?? "Reaction failed");
      }
      void queryClient.invalidateQueries({ queryKey });
    },
    [channelId, queryClient, queryKey],
  );

  const pinMessage = useCallback(
    async (messageId: string, pinned: boolean) => {
      if (!channelId) return;
      const res = await fetch(`/api/v1/channels/${channelId}/pins/${messageId}`, {
        method: pinned ? "DELETE" : "PUT",
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message ?? "Pin failed");
      }
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: ["pins", channelId] });
    },
    [channelId, queryClient, queryKey],
  );

  const editMessage = useCallback(
    async (messageId: string, content: string) => {
      if (!channelId) return;
      const res = await fetch(`/api/v1/channels/${channelId}/messages/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Edit failed");
      void queryClient.invalidateQueries({ queryKey });
    },
    [channelId, queryClient, queryKey],
  );

  const deleteMessage = useCallback(
    async (messageId: string) => {
      if (!channelId) return;
      const res = await fetch(`/api/v1/channels/${channelId}/messages/${messageId}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 204) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message ?? "Delete failed");
      }
      void queryClient.invalidateQueries({ queryKey });
    },
    [channelId, queryClient, queryKey],
  );

  return {
    messages,
    sendMessage,
    toggleReaction,
    pinMessage,
    editMessage,
    deleteMessage,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    hasOlder: query.hasNextPage,
    loadOlder: () => void query.fetchNextPage(),
    isFetchingOlder: query.isFetchingNextPage,
  };
}
