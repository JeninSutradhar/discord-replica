import { Link } from "@tanstack/react-router";
import { useDiscordApp } from "@/lib/discord-app-context";
import { ChannelIcon } from "../primitives";
import { X, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useRouterState } from "@tanstack/react-router";

export function BrowseChannelsModal({ onClose }: { onClose: () => void }) {
  const { servers } = useDiscordApp();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const serverId = pathname.match(/^\/channels\/([^/]+)/)?.[1];
  const server = servers.find((s) => s.id === serverId) ?? servers[0];
  const [q, setQ] = useState("");
  const channels = useMemo(
    () =>
      (server?.groups.flatMap((g) => g.channels.map((c) => ({ ...c, group: g.name }))) ?? []).filter(
        (c) => c.name.toLowerCase().includes(q.toLowerCase()),
      ),
    [server, q],
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/70 p-4 pt-[10vh]" onClick={onClose}>
      <div
        className="flex max-h-[70vh] w-full max-w-[480px] flex-col overflow-hidden rounded-[8px] bg-[#313338] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-dc-divider p-4">
          <Search className="h-5 w-5 text-dc-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Browse channels in ${server?.name ?? "server"}`}
            className="flex-1 bg-transparent text-[16px] text-dc-header outline-none placeholder:text-dc-muted"
          />
          <button type="button" onClick={onClose} className="text-dc-muted hover:text-dc-header">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="dc-scroll flex-1 overflow-y-auto p-2">
          {channels.map((c) => (
            <Link
              key={c.id}
              to="/channels/$serverId/$channelId"
              params={{ serverId: server!.id, channelId: c.id }}
              onClick={onClose}
              className="flex items-center gap-2 rounded-[4px] px-3 py-2 hover:bg-dc-modifier-hover"
            >
              <ChannelIcon kind={c.kind} className="text-dc-muted" />
              <span className="text-[16px] text-dc-header">{c.name}</span>
              <span className="ml-auto text-[12px] text-dc-muted">{c.group}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
