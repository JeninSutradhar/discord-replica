"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Search, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { emojiCategories, gifLibrary, stickerLibrary } from "@/lib/mock/pickers";
import { takeReactTarget } from "@/features/messages/reactTarget";
import { cn } from "@/lib/utils";

function insertComposer(text: string) {
  document.dispatchEvent(new CustomEvent("dc-composer-insert", { detail: text }));
}

/** Discord-style: picking a GIF sends it as a message immediately. */
function sendGifMessage(url: string) {
  document.dispatchEvent(new CustomEvent("dc-composer-send", { detail: url }));
}

type Tab = "gif" | "sticker" | "emoji";

function ExpressionShell({
  tab,
  onTab,
  onClose,
  children,
}: {
  tab: Tab;
  onTab: (t: Tab) => void;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 p-6" onClick={onClose}>
      <div
        className="mb-16 flex h-[420px] w-full max-w-[440px] overflow-hidden rounded-[8px] bg-[#2b2d31] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex w-12 flex-col items-center gap-2 border-r border-dc-divider bg-[#1e1f22] py-3">
          {(
            [
              ["gif", "GIF"],
              ["sticker", "S"],
              ["emoji", "😊"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onTab(id)}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-[8px] text-[11px] font-bold",
                tab === id ? "bg-dc-blurple text-white" : "text-dc-muted hover:bg-dc-modifier-hover",
              )}
              title={id}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex shrink-0 items-center justify-between border-b border-dc-divider px-3 py-2">
            <div className="flex gap-3 text-[14px] font-semibold">
              {(
                [
                  ["gif", "GIFs"],
                  ["sticker", "Stickers"],
                  ["emoji", "Emoji"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTab(id)}
                  className={cn(
                    tab === id ? "text-dc-header" : "text-dc-muted hover:text-dc-normal",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <button type="button" onClick={onClose} className="text-dc-muted hover:text-dc-header">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        </div>
      </div>
    </div>
  );
}

function useServerIdFromPath() {
  const pathname = usePathname();
  return useMemo(() => {
    const m = pathname?.match(/^\/channels\/([^/]+)/);
    const id = m?.[1];
    if (!id || id === "@me" || id === "nitro" || id === "shop" || id === "quests" || id === "discover") {
      return null;
    }
    return id;
  }, [pathname]);
}

function EmojiBody({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [custom, setCustom] = useState<{ id: string; name: string }[]>([]);
  const queryClient = useQueryClient();
  const serverId = useServerIdFromPath();

  useEffect(() => {
    if (!serverId) {
      setCustom([]);
      return;
    }
    void (async () => {
      const res = await fetch(`/api/v1/servers/${serverId}/emojis`);
      const json = await res.json().catch(() => ({}));
      if (res.ok) setCustom(json.data ?? []);
    })();
  }, [serverId]);

  const pick = async (emoji: string) => {
    const target = takeReactTarget();
    if (target) {
      const enc = encodeURIComponent(emoji);
      await fetch(
        `/api/v1/channels/${target.channelId}/messages/${target.messageId}/reactions/${enc}/@me`,
        { method: "PUT", headers: { "Content-Type": "application/json" }, body: "{}" },
      );
      void queryClient.invalidateQueries({ queryKey: ["messages", target.channelId] });
      onClose();
      return;
    }
    insertComposer(emoji);
    onClose();
  };

  const filteredCustom = custom.filter(
    (e) => !q || e.name.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <>
      <div className="flex items-center gap-2 border-b border-dc-divider px-3 py-2">
        <Search className="h-4 w-4 text-dc-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Find the perfect emoji"
          className="flex-1 bg-transparent text-[14px] outline-none"
        />
      </div>
      <div className="dc-scroll flex-1 overflow-y-auto p-3">
        {filteredCustom.length > 0 ? (
          <div className="mb-3">
            <p className="mb-1 text-[12px] font-bold text-dc-muted uppercase">Server Emoji</p>
            <div className="grid grid-cols-8 gap-1">
              {filteredCustom.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  title={`:${e.name}:`}
                  className="flex h-9 w-9 items-center justify-center rounded-[4px] text-[11px] font-semibold text-dc-header hover:bg-dc-modifier-hover"
                  onClick={() => void pick(`:${e.name}:`)}
                >
                  :{e.name.slice(0, 4)}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {emojiCategories.map((cat) => (
          <div key={cat.name} className="mb-3">
            <p className="mb-1 text-[12px] font-bold text-dc-muted uppercase">{cat.name}</p>
            <div className="grid grid-cols-8 gap-1">
              {cat.emojis
                .filter((e) => !q || e.includes(q))
                .map((e) => (
                  <button
                    key={e}
                    type="button"
                    className="flex h-9 w-9 items-center justify-center rounded-[4px] text-[22px] hover:bg-dc-modifier-hover"
                    onClick={() => void pick(e)}
                  >
                    {e}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function GifBody({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [gifs, setGifs] = useState<{ id: string; title: string; url: string; preview_url: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(q.trim()), 300);
    return () => window.clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ limit: "24" });
        if (debounced) params.set("q", debounced);
        const res = await fetch(`/api/v1/gifs/search?${params}`);
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          // Fallback to local curated list if Giphy unavailable
          setGifs(
            gifLibrary.map((g) => ({
              id: g.id,
              title: g.label,
              url: g.url,
              preview_url: g.url,
            })),
          );
          setError(json.error?.message ?? null);
        } else {
          setGifs(json.data?.gifs ?? []);
        }
      } catch {
        if (!cancelled) {
          setGifs(
            gifLibrary.map((g) => ({
              id: g.id,
              title: g.label,
              url: g.url,
              preview_url: g.url,
            })),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  return (
    <>
      <div className="flex shrink-0 items-center gap-2 border-b border-dc-divider px-3 py-2">
        <Search className="h-4 w-4 text-dc-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Find the perfect GIF"
          className="flex-1 bg-transparent text-[14px] outline-none"
        />
      </div>
      {error ? (
        <p className="shrink-0 px-3 pt-2 text-[11px] text-dc-muted">Using offline GIFs ({error})</p>
      ) : null}
      <div className="dc-scroll min-h-0 flex-1 overflow-y-auto p-3">
        {loading ? (
          <p className="py-10 text-center text-[14px] text-dc-muted">Loading GIFs…</p>
        ) : !gifs.length ? (
          <p className="py-10 text-center text-[14px] text-dc-muted">No GIFs found</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {gifs.map((g) => (
              <button
                key={g.id}
                type="button"
                title={g.title}
                className="relative block h-[120px] w-full overflow-hidden rounded-[4px] bg-black/40"
                onClick={() => {
                  sendGifMessage(g.url);
                  onClose();
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={g.preview_url}
                  alt={g.title}
                  className="absolute inset-0 h-full w-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function StickerBody({ onClose }: { onClose: () => void }) {
  return (
    <>
      <div className="flex items-center gap-2 border-b border-dc-divider px-3 py-2">
        <Search className="h-4 w-4 text-dc-muted" />
        <input
          placeholder="Find the perfect sticker"
          className="flex-1 bg-transparent text-[14px] outline-none"
        />
      </div>
      <div className="dc-scroll flex-1 overflow-y-auto p-3">
        <p className="mb-2 text-[12px] font-bold text-dc-muted uppercase">Frequently Used</p>
        <div className="grid grid-cols-3 gap-2">
          {stickerLibrary.map((s) => (
            <button
              key={s.id}
              type="button"
              className="flex flex-col items-center gap-1 rounded-[8px] bg-[#1e1f22] p-3 hover:bg-dc-modifier-hover"
              onClick={() => {
                insertComposer(s.emoji);
                onClose();
              }}
            >
              <span className="text-[40px] leading-none">{s.emoji}</span>
              <span className="text-[11px] text-dc-muted">{s.label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function ExpressionPicker({ initial, onClose }: { initial: Tab; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>(initial);
  return (
    <ExpressionShell tab={tab} onTab={setTab} onClose={onClose}>
      {tab === "emoji" ? <EmojiBody onClose={onClose} /> : null}
      {tab === "gif" ? <GifBody onClose={onClose} /> : null}
      {tab === "sticker" ? <StickerBody onClose={onClose} /> : null}
    </ExpressionShell>
  );
}

export function EmojiPicker({ onClose }: { onClose: () => void }) {
  return <ExpressionPicker initial="emoji" onClose={onClose} />;
}

export function GifPicker({ onClose }: { onClose: () => void }) {
  return <ExpressionPicker initial="gif" onClose={onClose} />;
}

export function StickerPicker({ onClose }: { onClose: () => void }) {
  return <ExpressionPicker initial="sticker" onClose={onClose} />;
}
