"use client";

import { useEffect, useState } from "react";
import { Copy, Trash2 } from "lucide-react";
import { useDiscordApp } from "@/lib/discord-app-context";

type InviteRow = {
  id: string;
  code: string;
  channel_id: string | null;
  uses: number;
  max_uses: number | null;
  max_age: number | null;
  expires_at: string | null;
  created_at: string;
  url: string;
};

export function ServerInvitesPanel({ serverId }: { serverId: string }) {
  const { openInvite } = useDiscordApp();
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch(`/api/v1/servers/${serverId}/invites`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to load invites");
      return;
    }
    setInvites(json.data ?? []);
  };

  useEffect(() => {
    void load();
  }, [serverId]);

  const copy = async (url: string) => {
    const full = `${window.location.origin}${url}`;
    await navigator.clipboard.writeText(full);
    setMsg("Invite link copied");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold text-dc-header">Invites</h2>
        <button
          type="button"
          onClick={() => openInvite(serverId)}
          className="h-8 rounded bg-dc-blurple px-3 text-[13px] font-medium text-white hover:bg-dc-blurple-hover"
        >
          Create Invite
        </button>
      </div>
      {error ? <p className="text-[14px] text-dc-red">{error}</p> : null}
      {msg ? <p className="text-[14px] text-dc-green">{msg}</p> : null}
      <div className="divide-y divide-dc-divider rounded-[8px] bg-[#2b2d31]">
        {invites.map((inv) => (
          <div key={inv.id} className="flex items-center gap-3 px-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[14px] text-dc-header">{inv.code}</p>
              <p className="text-[12px] text-dc-muted">
                Uses: {inv.uses}
                {inv.max_uses ? ` / ${inv.max_uses}` : " · unlimited"}
                {inv.expires_at
                  ? ` · expires ${new Date(inv.expires_at).toLocaleDateString()}`
                  : " · never expires"}
              </p>
            </div>
            <button
              type="button"
              title="Copy link"
              onClick={() => void copy(inv.url)}
              className="rounded p-1.5 text-dc-muted hover:bg-dc-modifier-hover hover:text-dc-header"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
        ))}
        {!invites.length ? (
          <p className="px-3 py-8 text-center text-[14px] text-dc-muted">
            No invites yet. Create one to invite people to your server.
          </p>
        ) : null}
      </div>
      <p className="flex items-center gap-1 text-[12px] text-dc-muted">
        <Trash2 className="h-3.5 w-3.5" />
        Invite revoke is available when an invite delete API is wired; copy/create work now.
      </p>
    </div>
  );
}
