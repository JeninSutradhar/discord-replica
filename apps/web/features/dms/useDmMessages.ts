"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { DmMessageDto } from "@/features/dms/serialize";
import { toUiMessages } from "@/features/messages/mapToUi";
import type { MessageDto } from "@/features/messages/serialize";
import type { Message } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import type { DmMessageRow } from "@/types/database";

type MessagesPage = { data: DmMessageDto[] };

function toGuildShape(d: DmMessageDto): MessageDto {
  return {
    id: d.id,
    channel_id: d.dm_channel_id,
    author: d.author,
    type: d.type,
    content: d.content,
    timestamp: d.timestamp,
    edited_timestamp: d.edited_timestamp,
    tts: false,
    mention_everyone: false,
    mentions: [],
    mention_roles: [],
    attachments: [],
    embeds: [],
    reactions: [],
    pinned: false,
    message_reference: d.message_reference,
    flags: d.flags,
  };
}

async function fetchMessages(dmId: string, before?: string): Promise<MessagesPage> {
  const params = new URLSearchParams({ limit: "50" });
  if (before) params.set("before", before);
  const res = await fetch(`/api/v1/dms/${dmId}/messages?${params}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error?.message ?? "Failed to load messages");
  return { data: json.data as DmMessageDto[] };
}

function flatten(data: InfiniteData<MessagesPage> | undefined): DmMessageDto[] {
  if (!data) return [];
  return data.pages
    .slice()
    .reverse()
    .flatMap((p) => p.data);
}

export function useDmMessages(dmId: string | undefined) {
  const queryClient = useQueryClient();
  const { replyTo, setReplyTo } = useDiscordApp();
  const queryKey = useMemo(() => ["dm-messages", dmId] as const, [dmId]);
  const stickBottom = useRef(true);

  const query = useInfiniteQuery({
    queryKey,
    enabled: !!dmId,
    queryFn: ({ pageParam }) => fetchMessages(dmId!, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.data.length ? last.data[0]?.id : undefined),
  });

  const dtos = flatten(query.data);
  const messages: Message[] = useMemo(
    () => toUiMessages(dtos.map(toGuildShape)),
    [dtos],
  );

  useEffect(() => {
    const latest = dtos[dtos.length - 1];
    if (!dmId || !latest) return;
    void fetch(`/api/v1/dms/${dmId}/read`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message_id: latest.id }),
    });
  }, [dmId, dtos]);

  useEffect(() => {
    if (!dmId) return;
    const supabase = createClient();
    const filter = `dm_channel_id=eq.${dmId}`;

    const sub = supabase
      .channel(`lovable-dm-messages:${dmId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "dm_messages", filter },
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
          const row = payload.new as DmMessageRow;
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
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(sub);
    };
  }, [dmId, queryClient, queryKey]);

  const send = useMutation({
    mutationFn: async (content: string) => {
      const res = await fetch(`/api/v1/dms/${dmId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          reply_to_id: replyTo?.messageId ?? null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Send failed");
      return json.data as DmMessageDto;
    },
    onSuccess: () => {
      setReplyTo(null);
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const sendMessage = useCallback(
    (content: string) => {
      if (!dmId || !content.trim()) return;
      stickBottom.current = true;
      send.mutate(content.trim());
    },
    [dmId, send],
  );

  return {
    messages,
    sendMessage,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    hasOlder: query.hasNextPage,
    loadOlder: () => void query.fetchNextPage(),
    isFetchingOlder: query.isFetchingNextPage,
  };
}
