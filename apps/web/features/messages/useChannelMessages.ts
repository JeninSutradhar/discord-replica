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

/** Newest messages live in pages[0] (API returns ascending after reverse). */
function upsertMessage(
  old: InfiniteData<MessagesPage> | undefined,
  message: MessageDto,
): InfiniteData<MessagesPage> {
  if (!old || old.pages.length === 0) {
    return { pages: [{ data: [message] }], pageParams: [undefined] };
  }

  let replaced = false;
  const pages = old.pages.map((page) => {
    const data = page.data.map((m) => {
      if (m.id === message.id || (message.nonce && m.nonce === message.nonce)) {
        replaced = true;
        return message;
      }
      return m;
    });
    return { ...page, data };
  });

  if (replaced) return { ...old, pages };

  // Drop any optimistic twin with same nonce
  const cleaned = pages.map((page) => ({
    ...page,
    data: page.data.filter((m) => !(message.nonce && m.nonce === message.nonce && m.id !== message.id)),
  }));

  const [first, ...rest] = cleaned;
  return {
    ...old,
    pages: [{ ...first, data: [...first.data, message] }, ...rest],
  };
}

function removeMessage(
  old: InfiniteData<MessagesPage> | undefined,
  id: string,
): InfiniteData<MessagesPage> | undefined {
  if (!old) return old;
  return {
    ...old,
    pages: old.pages.map((p) => ({
      data: p.data.filter((m) => m.id !== id && m.nonce !== id),
    })),
  };
}

export function useChannelMessages(channelId: string | undefined) {
  const queryClient = useQueryClient();
  const { replyTo, setReplyTo, me } = useDiscordApp();
  const queryKey = useMemo(() => ["messages", channelId] as const, [channelId]);
  const stickBottom = useRef(true);
  const lastReadId = useRef<string | null>(null);

  const query = useInfiniteQuery({
    queryKey,
    enabled: !!channelId,
    queryFn: ({ pageParam }) => fetchMessages(channelId!, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.data.length ? last.data[0]?.id : undefined),
    staleTime: 15_000,
  });

  const messages: Message[] = useMemo(
    () => toUiMessages(flatten(query.data)),
    [query.data],
  );
  const latestId = useMemo(() => {
    const dtos = flatten(query.data);
    return dtos[dtos.length - 1]?.id;
  }, [query.data]);

  useEffect(() => {
    if (!channelId || !latestId || lastReadId.current === latestId) return;
    lastReadId.current = latestId;
    void fetch(`/api/v1/channels/${channelId}/read`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message_id: latestId }),
    });
  }, [channelId, latestId]);

  useEffect(() => {
    if (!channelId) return;
    const supabase = createClient();
    const filter = `channel_id=eq.${channelId}`;
    const myId = me?.id;

    const patchReaction = (
      messageId: string,
      emoji: string,
      userId: string,
      delta: 1 | -1,
    ) => {
      queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((p) => ({
            data: p.data.map((m) => {
              if (m.id !== messageId) return m;
              const reactions = [...m.reactions];
              const idx = reactions.findIndex((r) => r.emoji === emoji);
              const isMe = userId === myId;
              if (idx >= 0) {
                const nextCount = reactions[idx].count + delta;
                if (nextCount <= 0) {
                  reactions.splice(idx, 1);
                } else {
                  reactions[idx] = {
                    ...reactions[idx],
                    count: nextCount,
                    me: isMe
                      ? delta > 0
                        ? true
                        : reactions[idx].me && userId === myId
                          ? false
                          : reactions[idx].me
                      : reactions[idx].me,
                  };
                  if (isMe && delta < 0) {
                    reactions[idx] = { ...reactions[idx], me: false };
                  }
                  if (isMe && delta > 0) {
                    reactions[idx] = { ...reactions[idx], me: true };
                  }
                }
              } else if (delta > 0) {
                reactions.push({ emoji, count: 1, me: isMe });
              }
              return { ...m, reactions };
            }),
          })),
        };
      });
    };

    const sub = supabase
      .channel(`messages:${channelId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages", filter },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const id = (payload.old as { id?: string }).id;
            if (!id) return;
            queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) =>
              removeMessage(old, id),
            );
            return;
          }

          const row = payload.new as MessageRow;
          if (row.deleted_at) {
            queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) =>
              removeMessage(old, row.id),
            );
            return;
          }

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
                          content: row.content,
                          edited_timestamp: row.edited_at,
                          pinned: row.pinned,
                        }
                      : m,
                  ),
                })),
              };
            });
            return;
          }

          const existing = queryClient.getQueryData<InfiniteData<MessagesPage>>(queryKey);
          const known = existing?.pages.some((p) => p.data.some((m) => m.id === row.id));
          if (known) return;
          void queryClient.invalidateQueries({ queryKey });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "message_reactions" },
        (payload) => {
          const row = (payload.eventType === "DELETE" ? payload.old : payload.new) as {
            message_id?: string;
            emoji_name?: string;
            user_id?: string;
          };
          if (!row.message_id || !row.emoji_name || !row.user_id) return;
          const existing = queryClient.getQueryData<InfiniteData<MessagesPage>>(queryKey);
          const known = existing?.pages.some((p) =>
            p.data.some((m) => m.id === row.message_id),
          );
          if (!known) return;
          // Skip own optimistic updates — toggleReaction already patched cache
          if (row.user_id === myId) return;
          patchReaction(
            row.message_id,
            row.emoji_name,
            row.user_id,
            payload.eventType === "DELETE" ? -1 : 1,
          );
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(sub);
    };
  }, [channelId, queryClient, queryKey, me?.id]);

  const send = useMutation({
    mutationFn: async (vars: SendPayload & { nonce: string }) => {
      const res = await fetch(`/api/v1/channels/${channelId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: vars.content,
          attachment_media_ids: vars.attachment_media_ids ?? [],
          reply_to_id: replyTo?.messageId ?? null,
          nonce: vars.nonce,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Send failed");
      return json.data as MessageDto;
    },
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<InfiniteData<MessagesPage>>(queryKey);

      const optimistic: MessageDto = {
        id: `temp:${vars.nonce}`,
        channel_id: channelId!,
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
        content: vars.content,
        timestamp: new Date().toISOString(),
        edited_timestamp: null,
        tts: false,
        mention_everyone: false,
        mentions: [],
        mention_roles: [],
        attachments: [],
        embeds: [],
        reactions: [],
        pinned: false,
        message_reference: replyTo ? { message_id: replyTo.messageId } : null,
        flags: 0,
        nonce: vars.nonce,
      };

      queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) =>
        upsertMessage(old, optimistic),
      );
      setReplyTo(null);
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(queryKey, ctx.previous);
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) =>
        upsertMessage(old, data),
      );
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
        nonce: crypto.randomUUID(),
      });
    },
    [channelId, send],
  );

  const toggleReaction = useCallback(
    async (messageId: string, emoji: string, meReacted: boolean) => {
      if (!channelId) return;
      const enc = encodeURIComponent(emoji);
      const url = `/api/v1/channels/${channelId}/messages/${messageId}/reactions/${enc}/@me`;

      // Optimistic reaction toggle
      queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((p) => ({
            data: p.data.map((m) => {
              if (m.id !== messageId) return m;
              const reactions = [...m.reactions];
              const idx = reactions.findIndex((r) => r.emoji === emoji);
              if (meReacted) {
                if (idx >= 0) {
                  const next = { ...reactions[idx], count: reactions[idx].count - 1, me: false };
                  if (next.count <= 0) reactions.splice(idx, 1);
                  else reactions[idx] = next;
                }
              } else if (idx >= 0) {
                reactions[idx] = {
                  ...reactions[idx],
                  count: reactions[idx].count + 1,
                  me: true,
                };
              } else {
                reactions.push({ emoji, count: 1, me: true });
              }
              return { ...m, reactions };
            }),
          })),
        };
      });

      const res = await fetch(url, {
        method: meReacted ? "DELETE" : "PUT",
        headers: meReacted ? undefined : { "Content-Type": "application/json" },
        body: meReacted ? undefined : "{}",
      });
      if (!res.ok) {
        void queryClient.invalidateQueries({ queryKey });
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message ?? "Reaction failed");
      }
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
      queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((p) => ({
            data: p.data.map((m) => (m.id === messageId ? { ...m, pinned: !pinned } : m)),
          })),
        };
      });
      void queryClient.invalidateQueries({ queryKey: ["pins", channelId] });
    },
    [channelId, queryClient, queryKey],
  );

  const editMessage = useCallback(
    async (messageId: string, content: string) => {
      if (!channelId) return;
      queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((p) => ({
            data: p.data.map((m) =>
              m.id === messageId
                ? { ...m, content, edited_timestamp: new Date().toISOString() }
                : m,
            ),
          })),
        };
      });
      const res = await fetch(`/api/v1/channels/${channelId}/messages/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        void queryClient.invalidateQueries({ queryKey });
        throw new Error(json.error?.message ?? "Edit failed");
      }
      if (json.data) {
        queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) =>
          upsertMessage(old, json.data as MessageDto),
        );
      }
    },
    [channelId, queryClient, queryKey],
  );

  const deleteMessage = useCallback(
    async (messageId: string) => {
      if (!channelId) return;
      queryClient.setQueryData<InfiniteData<MessagesPage>>(queryKey, (old) =>
        removeMessage(old, messageId),
      );
      const res = await fetch(`/api/v1/channels/${channelId}/messages/${messageId}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 204) {
        void queryClient.invalidateQueries({ queryKey });
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message ?? "Delete failed");
      }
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
