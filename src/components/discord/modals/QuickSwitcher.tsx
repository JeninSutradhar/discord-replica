import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useDiscordApp } from "@/lib/discord-app-context";
import { dmList, getUser } from "@/lib/discord-data";
import { Hash, AtSign, Users } from "lucide-react";

export function QuickSwitcher({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const { servers } = useDiscordApp();
  const navigate = useNavigate();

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
      .map((d) => ({ dm: d, user: getUser(d.userId) }))
      .filter(({ user }) => user.name.toLowerCase().includes(query))
      .map(({ dm, user }) => ({
        type: "dm" as const,
        id: dm.id,
        label: user.name,
        sub: "Direct Message",
        href: { serverId: "@me", channelId: dm.id },
      }));
    const people = [
      { type: "friends" as const, id: "friends", label: "Friends", sub: "Home" },
    ].filter((i) => i.label.toLowerCase().includes(query) || !query);
    return [...people, ...dms.slice(0, 8), ...channels.slice(0, 12)];
  }, [q, servers]);

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/70 p-4 pt-[15vh]" onClick={onClose}>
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
                  navigate({ to: "/channels/$serverId", params: { serverId: "@me" } });
                } else {
                  navigate({
                    to: "/channels/$serverId/$channelId",
                    params: r.href!,
                  });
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
        </div>
      </div>
    </div>
  );
}
