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

function upsertDm(
  old: InfiniteData<MessagesPage> | undefined,
  message: DmMessageDto,
): InfiniteData<MessagesPage> {
  if (!old || old.pages.length === 0) {
    return { pages: [{ data: [message] }], pageParams: [undefined] };
  }
  let replaced = false;
  const pages = old.pages.map((page) => ({
    ...page,
    data: page.data.map((m) => {
      if (m.id === message.id) {
        replaced = true;
        return message;
      }
      return m;
    }),
  }));
  if (replaced) return { ...old, pages };
  const [first, ...rest] = pages;
  return { ...old, pages: [{ ...first, data: [...first.data, message] }, ...rest] };
}

export function useDmMessages(dmId: string | undefined) {
  const queryClient = useQueryClient();
  const { replyTo, setReplyTo, me } = useDiscordApp();
  const queryKey = useMemo(() => ["dm-messages", dmId] as const, [dmId]);
  const stickBottom = useRef(true);
  const lastReadId = useRef<string | null>(null);

  const query = useInfiniteQuery({
    queryKey,
    enabled: !!dmId,
    queryFn: ({ pageParam }) => fetchMessages(dmId!, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.data.length ? last.data[0]?.id : undefined),
    staleTime: 15_000,
  });

  const dtos = flatten(query.data);
  const messages: Message[] = useMemo(
    () => toUiMessages(dtos.map(toGuildShape)),
    [dtos],
  );
  const latestId = dtos[dtos.length - 1]?.id;

  useEffect(() => {
    if (!dmId || !latestId || lastReadId.current === latestId) return;
    lastReadId.current = latestId;
    void fetch(`/api/v1/dms/${dmId}/read`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message_id: latestId }),
    });
  }, [dmId, latestId]);

  useEffect(() => {
    if (!dmId) return;
    const supabase = createClient();
    const filter = `dm_channel_id=eq.${dmId}`;

    const sub = supabase
      .channel(`dm-messages:${dmId}`)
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
          const existing = queryClient.getQueryData<InfiniteData<MessagesPage>>(queryKey);
          const known = existing?.pages.some((p) => p.data.some((m) => m.id === row.id));
          if (known) {
            if (payload.eventType === "UPDATE") {
              queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) => {
                if (!old) return old;
                return {
                  ...old,
                  pages: old.pages.map((p) => ({
                    data: p.data.map((m) =>
                      m.id === row.id
                        ? {
                            ...m,
                            content: row.content ?? "",
                            edited_timestamp: row.edited_at,
                          }
                        : m,
                    ),
                  })),
                };
              });
            }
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
    onMutate: async (content) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<InfiniteData<MessagesPage>>(queryKey);
      const tempId = `temp:${crypto.randomUUID()}`;
      const optimistic: DmMessageDto = {
        id: tempId,
        dm_channel_id: dmId!,
        author: me
          ? {
              id: me.id,
              username: me.tag?.label ?? me.name,
              display_name: me.name,
              avatar_url: me.avatar || null,
              banner_url: null,
              bio: null,
              pronouns: null,
              phone: null,
              accent_color: me.color ?? null,
              banner_color: null,
              nameplate: null,
              avatar_decoration: null,
              profile_effect: null,
              profile_frame: null,
              display_name_font: null,
              status: me.status === "offline" ? "invisible" : me.status,
              custom_status: null,
              custom_status_emoji: null,
              custom_status_expires_at: null,
              premium_type: 0,
              created_at: new Date().toISOString(),
            }
          : null,
        type: replyTo ? "reply" : "default",
        content,
        timestamp: new Date().toISOString(),
        edited_timestamp: null,
        flags: 0,
        message_reference: replyTo ? { message_id: replyTo.messageId } : null,
      };
      queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) =>
        upsertDm(old, optimistic),
      );
      setReplyTo(null);
      return { previous, tempId };
    },
    onError: (_e, _c, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKey, ctx.previous);
    },
    onSuccess: (data, _c, ctx) => {
      queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) => {
        if (!old) return upsertDm(old, data);
        // Replace temp with server row
        return {
          ...old,
          pages: old.pages.map((p) => ({
            data: p.data.map((m) => (m.id === ctx?.tempId ? data : m.id === data.id ? data : m)),
          })),
        };
      });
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

  const editMessage = useCallback(
    async (messageId: string, content: string) => {
      if (!dmId) return;
      const res = await fetch(`/api/v1/dms/${dmId}/messages/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Edit failed");
      if (json.data) {
        queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) =>
          upsertDm(old, json.data as DmMessageDto),
        );
      }
    },
    [dmId, queryClient, queryKey],
  );

  const deleteMessage = useCallback(
    async (messageId: string) => {
      if (!dmId) return;
      const res = await fetch(`/api/v1/dms/${dmId}/messages/${messageId}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 204) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message ?? "Delete failed");
      }
      queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((p) => ({
            data: p.data.filter((m) => m.id !== messageId),
          })),
        };
      });
    },
    [dmId, queryClient, queryKey],
  );

  return {
    messages,
    sendMessage,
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
