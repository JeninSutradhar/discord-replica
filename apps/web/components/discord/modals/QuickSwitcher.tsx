"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useDiscordApp } from "@/lib/discord-app-context";
import { useDmList } from "@/features/dms/useDmList";
import { Hash, AtSign, Users, Search } from "lucide-react";

type MsgHit = {
  id: string;
  content: string;
  channel_id: string;
  author: { display_name: string } | null;
};

export function QuickSwitcher({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [msgHits, setMsgHits] = useState<MsgHit[]>([]);
  const { servers } = useDiscordApp();
  const { data: dmList = [] } = useDmList();
  const router = useRouter();

  const results = useMemo(() => {
    const query = q.toLowerCase();
    const channels = servers.flatMap((s) =>
      s.groups.flatMap((g) =>
        g.channels
          .filter((c) => c.kind !== "voice" && c.name.includes(query))
          .map((c) => ({
            type: "channel" as const,
            id: `${s.id}-${c.id}`,
            label: `#${c.name}`,
            sub: s.name,
            href: { serverId: s.id, channelId: c.id },
          })),
      ),
    );
    const dms = dmList
      .filter((d) => d.name.toLowerCase().includes(query))
      .map((dm) => ({
        type: "dm" as const,
        id: dm.id,
        label: dm.name,
        sub: "Direct Message",
        href: { serverId: "@me", channelId: dm.id },
      }));
    const people = [
      { type: "friends" as const, id: "friends", label: "Friends", sub: "Home" },
    ].filter((i) => i.label.toLowerCase().includes(query) || !query);
    return [...people, ...dms.slice(0, 8), ...channels.slice(0, 12)];
  }, [q, servers, dmList]);

  useEffect(() => {
    if (q.trim().length < 2) {
      setMsgHits([]);
      return;
    }
    const t = window.setTimeout(() => {
      void (async () => {
        const sp = new URLSearchParams({ q: q.trim(), limit: "5" });
        const res = await fetch(`/api/v1/search/messages?${sp}`);
        const json = await res.json().catch(() => ({}));
        if (res.ok) setMsgHits(json.data ?? []);
      })();
    }, 300);
    return () => window.clearTimeout(t);
  }, [q]);

  const serverForChannel = (channelId: string) => {
    for (const s of servers) {
      if (s.groups.some((g) => g.channels.some((c) => c.id === channelId))) return s.id;
    }
    return null;
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/70 p-4 pt-[15vh]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[560px] overflow-hidden rounded-[8px] bg-[#1e1f22] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Where would you like to go?"
          className="h-14 w-full border-b border-dc-divider bg-transparent px-4 text-[18px] text-dc-header outline-none"
        />
        <div className="dc-scroll max-h-[360px] overflow-y-auto p-2">
          {results.map((r) => (
            <button
              key={r.id}
              type="button"
              className="flex w-full items-center gap-3 rounded-[4px] px-3 py-2 text-left hover:bg-dc-blurple"
              onClick={() => {
                if (r.type === "friends") {
                  router.push("/channels/@me");
                } else if (r.href) {
                  router.push(`/channels/${r.href.serverId}/${r.href.channelId}`);
                }
                onClose();
              }}
            >
              {r.type === "channel" ? (
                <Hash className="h-5 w-5 text-dc-muted" />
              ) : r.type === "dm" ? (
                <AtSign className="h-5 w-5 text-dc-muted" />
              ) : (
                <Users className="h-5 w-5 text-dc-muted" />
              )}
              <span className="flex-1">
                <span className="block text-[16px] text-dc-header">{r.label}</span>
                <span className="block text-[12px] text-dc-muted">{r.sub}</span>
              </span>
            </button>
          ))}
          {msgHits.length > 0 && (
            <>
              <p className="mt-2 px-3 py-1 text-[11px] font-bold tracking-wide text-dc-muted uppercase">
                Messages
              </p>
              {msgHits.map((h) => {
                const sid = serverForChannel(h.channel_id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    className="flex w-full items-center gap-3 rounded-[4px] px-3 py-2 text-left hover:bg-dc-blurple"
                    onClick={() => {
                      if (sid) {
                        router.push(`/channels/${sid}/${h.channel_id}`);
                        onClose();
                      }
                    }}
                  >
                    <Search className="h-5 w-5 shrink-0 text-dc-muted" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] text-dc-header">
                        {h.author?.display_name ?? "Unknown"}: {h.content}
                      </span>
                    </span>
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
