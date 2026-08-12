"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PinOff, X } from "lucide-react";
import type { MessageDto } from "@/features/messages/serialize";
import { useChannelPermissions } from "@/features/permissions/useChannelPermissions";
import { Avatar } from "../primitives";
import { LoadingSpinner } from "../loading/Skeletons";

function EmptyPopout({
  title,
  body,
  onClose,
}: {
  title: string;
  body: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40 p-4 pt-16" onClick={onClose}>
      <div
        className="h-fit w-[420px] overflow-hidden rounded-[8px] bg-[#313338] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-dc-divider px-4 py-3">
          <h3 className="text-[16px] font-semibold text-dc-header">{title}</h3>
          <button type="button" onClick={onClose}>
            <X className="h-5 w-5 text-dc-muted" />
          </button>
        </div>
        <p className="px-4 py-10 text-center text-[14px] text-dc-muted">{body}</p>
      </div>
    </div>
  );
}

export function PinsPopout({ onClose }: { onClose: () => void }) {
  const params = useParams<{ channelId?: string; serverId?: string }>();
  const channelId = params.channelId;
  const serverId = params.serverId;
  const isDm = serverId === "@me" || serverId === "me";
  const queryClient = useQueryClient();
  const { data: perms } = useChannelPermissions(channelId);
  const canUnpin = perms?.manage_messages === true;
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data: pins = [], isLoading } = useQuery({
    queryKey: ["pins", channelId],
    enabled: !!channelId && !isDm,
    queryFn: async () => {
      const res = await fetch(`/api/v1/channels/${channelId}/pins`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to load pins");
      return json.data as MessageDto[];
    },
  });

  const unpin = async (messageId: string) => {
    if (!channelId || busyId) return;
    setBusyId(messageId);
    try {
      const res = await fetch(`/api/v1/channels/${channelId}/pins/${messageId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message ?? "Unpin failed");
      }
      void queryClient.invalidateQueries({ queryKey: ["pins", channelId] });
      void queryClient.invalidateQueries({ queryKey: ["messages", channelId] });
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Unpin failed");
    } finally {
      setBusyId(null);
    }
  };

  if (isDm || !channelId) {
    return (
      <EmptyPopout title="Pinned Messages" body="No pinned messages yet." onClose={onClose} />
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40 p-4 pt-16" onClick={onClose}>
      <div
        className="flex max-h-[80vh] w-[420px] flex-col overflow-hidden rounded-[8px] bg-[#313338] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-dc-divider px-4 py-3">
          <h3 className="text-[16px] font-semibold text-dc-header">Pinned Messages</h3>
          <button type="button" onClick={onClose}>
            <X className="h-5 w-5 text-dc-muted" />
          </button>
        </div>
        <div className="dc-scroll flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex justify-center py-10">
              <LoadingSpinner />
            </div>
          ) : !pins.length ? (
            <p className="px-4 py-10 text-center text-[14px] text-dc-muted">
              No pinned messages yet.
            </p>
          ) : (
            pins.map((m) => {
              const author = m.author;
              const name = author?.display_name ?? "Unknown";
              const avatar = author?.avatar_url ?? "";
              return (
                <div key={m.id} className="group border-b border-dc-divider px-4 py-3">
                  <div className="flex gap-3">
                    <Avatar src={avatar} alt={name} size={32} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[14px] font-semibold text-dc-header">{name}</p>
                        {canUnpin ? (
                          <button
                            type="button"
                            title="Unpin"
                            disabled={busyId === m.id}
                            onClick={() => void unpin(m.id)}
                            className="shrink-0 rounded p-1 text-dc-muted opacity-0 transition-opacity hover:bg-dc-modifier-hover hover:text-dc-header group-hover:opacity-100 disabled:opacity-50"
                          >
                            <PinOff className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[14px] whitespace-pre-wrap text-dc-normal">
                        {m.content || (m.attachments[0] ? "[Attachment]" : "")}
                      </p>
                      {m.attachments[0]?.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={m.attachments[0].url}
                          alt=""
                          className="mt-2 max-h-40 rounded object-cover"
                        />
                      ) : null}
                      <button
                        type="button"
                        className="mt-2 text-[12px] text-dc-link hover:underline"
                        onClick={() => {
                          onClose();
                          document
                            .getElementById(`msg-${m.id}`)
                            ?.scrollIntoView({ behavior: "smooth", block: "center" });
                        }}
                      >
                        Jump to message
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function InboxPopout({ onClose }: { onClose: () => void }) {
  const [items, setItems] = useState<
    {
      id: string;
      title: string;
      body: string | null;
      read_at: string | null;
      reference: { server_id?: string; channel_id?: string; message_id?: string };
    }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/v1/users/me/inbox?category=mentions");
      const json = await res.json().catch(() => ({}));
      setLoading(false);
      if (res.ok) setItems(json.data ?? []);
    })();
  }, []);

  const markAll = async () => {
    await fetch("/api/v1/users/me/inbox", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    setItems((prev) => prev.map((i) => ({ ...i, read_at: i.read_at ?? new Date().toISOString() })));
  };

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40 p-4 pt-16" onClick={onClose}>
      <div
        className="flex max-h-[80vh] w-[420px] flex-col overflow-hidden rounded-[8px] bg-[#313338] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-dc-divider px-4 py-3">
          <h3 className="text-[16px] font-semibold text-dc-header">Inbox</h3>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => void markAll()} className="text-[12px] text-dc-link">
              Mark all read
            </button>
            <button type="button" onClick={onClose}>
              <X className="h-5 w-5 text-dc-muted" />
            </button>
          </div>
        </div>
        <div className="dc-scroll flex-1 overflow-y-auto">
          {loading ? (
            <p className="px-4 py-10 text-center text-[14px] text-dc-muted">Loading…</p>
          ) : !items.length ? (
            <p className="px-4 py-10 text-center text-[14px] text-dc-muted">
              You&apos;re all caught up — no mentions yet.
            </p>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`block w-full border-b border-dc-divider px-4 py-3 text-left hover:bg-dc-modifier-hover ${
                  item.read_at ? "opacity-70" : ""
                }`}
                onClick={() => {
                  void fetch(`/api/v1/users/me/inbox/${item.id}/read`, { method: "POST" });
                  const ref = item.reference;
                  if (ref.server_id && ref.channel_id) {
                    router.push(`/channels/${ref.server_id}/${ref.channel_id}`);
                    onClose();
                  }
                }}
              >
                <p className="text-[14px] font-semibold text-dc-header">{item.title}</p>
                {item.body ? (
                  <p className="mt-0.5 line-clamp-2 text-[13px] text-dc-muted">{item.body}</p>
                ) : null}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function ThreadsPanel({ onClose }: { onClose: () => void }) {
  const params = useParams<{ serverId?: string; channelId?: string }>();
  const router = useRouter();
  const [threads, setThreads] = useState<{ id: string; name: string | null; archived?: boolean }[]>(
    [],
  );
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const channelId = params.channelId;
  const serverId = params.serverId;
  const { data: perms } = useChannelPermissions(channelId);
  const canCreate = perms?.create_public_threads !== false;

  const load = async () => {
    if (!channelId) return;
    const res = await fetch(`/api/v1/channels/${channelId}/threads`);
    const json = await res.json().catch(() => ({}));
    if (res.ok) setThreads(json.data ?? []);
  };

  useEffect(() => {
    void load();
  }, [channelId]);

  const create = async () => {
    if (!channelId || !name.trim()) return;
    setError(null);
    const res = await fetch(`/api/v1/channels/${channelId}/threads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to create thread");
      return;
    }
    setName("");
    await load();
    if (serverId && json.data?.id) {
      router.push(`/channels/${serverId}/${json.data.id}`);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40" onClick={onClose}>
      <div
        className="flex h-full w-[420px] flex-col bg-[#313338] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-dc-divider px-4 py-3">
          <h3 className="text-[16px] font-semibold text-dc-header">Threads</h3>
          <button type="button" onClick={onClose}>
            <X className="h-5 w-5 text-dc-muted" />
          </button>
        </div>
        {canCreate ? (
          <div className="border-b border-dc-divider p-3">
            {error ? <p className="mb-2 text-[12px] text-dc-red">{error}</p> : null}
            <div className="flex gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="New thread name"
                className="h-9 flex-1 rounded bg-dc-input px-2 text-[14px] outline-none"
              />
              <button
                type="button"
                onClick={() => void create()}
                className="h-9 rounded bg-dc-blurple px-3 text-[13px] text-white"
              >
                Create
              </button>
            </div>
          </div>
        ) : null}
        <div className="dc-scroll flex-1 overflow-y-auto p-2">
          {!threads.length ? (
            <p className="px-4 py-16 text-center text-[14px] text-dc-muted">
              No threads in this channel yet.
            </p>
          ) : (
            threads.map((t) => (
              <button
                key={t.id}
                type="button"
                className="mb-1 block w-full rounded px-3 py-2 text-left hover:bg-dc-modifier-hover"
                onClick={() => {
                  if (serverId) {
                    router.push(`/channels/${serverId}/${t.id}`);
                    onClose();
                  }
                }}
              >
                <span className="text-[14px] font-medium text-dc-header">
                  {t.name ?? "thread"}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function SearchPopout({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<
    { id: string; content: string; channel_id: string; author: { display_name: string } | null }[]
  >([]);
  const [searching, setSearching] = useState(false);
  const params = useParams<{ serverId?: string; channelId?: string }>();
  const router = useRouter();

  useEffect(() => {
    if (q.trim().length < 2) {
      setHits([]);
      return;
    }
    const t = window.setTimeout(() => {
      void (async () => {
        setSearching(true);
        const sp = new URLSearchParams({ q: q.trim(), limit: "20" });
        if (params.serverId && params.serverId !== "@me" && params.serverId !== "me") {
          sp.set("server_id", params.serverId);
        }
        const res = await fetch(`/api/v1/search/messages?${sp}`);
        const json = await res.json().catch(() => ({}));
        setSearching(false);
        if (res.ok) setHits(json.data ?? []);
      })();
    }, 250);
    return () => window.clearTimeout(t);
  }, [q, params.serverId]);

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40 p-4 pt-14" onClick={onClose}>
      <div
        className="flex max-h-[80vh] w-[420px] flex-col rounded-[8px] bg-[#313338] p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search"
          className="h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-[16px] outline-none"
        />
        <div className="dc-scroll mt-3 flex-1 overflow-y-auto">
          {searching ? (
            <p className="text-[13px] text-dc-muted">Searching…</p>
          ) : !hits.length && q.trim().length >= 2 ? (
            <p className="text-[13px] text-dc-muted">No results in channels you can view.</p>
          ) : (
            hits.map((h) => (
              <button
                key={h.id}
                type="button"
                className="mb-1 block w-full rounded-[4px] px-2 py-2 text-left hover:bg-dc-modifier-hover"
                onClick={() => {
                  if (params.serverId) {
                    router.push(`/channels/${params.serverId}/${h.channel_id}`);
                    onClose();
                  }
                }}
              >
                <p className="text-[12px] font-semibold text-dc-header">
                  {h.author?.display_name ?? "Unknown"}
                </p>
                <p className="line-clamp-2 text-[13px] text-dc-muted">{h.content}</p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
