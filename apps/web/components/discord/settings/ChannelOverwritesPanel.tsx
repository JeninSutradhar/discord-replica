"use client";

import { useEffect, useState } from "react";
import { Permission } from "@/lib/permissions/bits";

type Role = { id: string; name: string; is_everyone: boolean };
type Channel = { id: string; name: string | null; type: string };

const DENY_BITS = [
  { bit: Permission.VIEW_CHANNEL, label: "View Channel" },
  { bit: Permission.SEND_MESSAGES, label: "Send Messages" },
  { bit: Permission.ADD_REACTIONS, label: "Add Reactions" },
];

export function ChannelOverwritesPanel({ serverId }: { serverId: string }) {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [channelId, setChannelId] = useState("");
  const [roleId, setRoleId] = useState("");
  const [deny, setDeny] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const [cRes, rRes] = await Promise.all([
        fetch(`/api/v1/servers/${serverId}/channels`),
        fetch(`/api/v1/servers/${serverId}/roles`),
      ]);
      const cJson = await cRes.json().catch(() => ({}));
      const rJson = await rRes.json().catch(() => ({}));
      if (cRes.ok) {
        const list = (cJson.data as Channel[]).filter((c) => c.type !== "guild_category");
        setChannels(list);
        if (list[0]) setChannelId(list[0].id);
      }
      if (rRes.ok) {
        const list = rJson.data as Role[];
        setRoles(list);
        const everyone = list.find((r) => r.is_everyone);
        if (everyone) setRoleId(everyone.id);
      }
    })();
  }, [serverId]);

  const save = async () => {
    if (!channelId || !roleId) return;
    setError(null);
    setMessage(null);
    const res = await fetch(
      `/api/v1/channels/${channelId}/permission-overwrites/role/${roleId}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allow: "0", deny: String(deny) }),
      },
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to save overwrite");
      return;
    }
    setMessage("Overwrite saved");
  };

  const clear = async () => {
    if (!channelId || !roleId) return;
    const res = await fetch(
      `/api/v1/channels/${channelId}/permission-overwrites/role/${roleId}`,
      { method: "DELETE" },
    );
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error?.message ?? "Failed to clear");
      return;
    }
    setDeny(0);
    setMessage("Overwrite cleared");
  };

  return (
    <div className="space-y-4">
      <h2 className="text-[20px] font-bold text-dc-header">Channel Permissions</h2>
      <p className="text-[14px] text-dc-muted">
        Deny permissions for a role on a channel (e.g. remove Send Messages from @everyone).
      </p>
      {error ? <p className="text-[14px] text-dc-red">{error}</p> : null}
      {message ? <p className="text-[14px] text-dc-green">{message}</p> : null}
      <label className="block text-[12px] font-bold text-dc-muted uppercase">
        Channel
        <select
          value={channelId}
          onChange={(e) => setChannelId(e.target.value)}
          className="mt-1 h-9 w-full rounded bg-dc-input px-2 outline-none"
        >
          {channels.map((c) => (
            <option key={c.id} value={c.id}>
              #{c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-[12px] font-bold text-dc-muted uppercase">
        Role
        <select
          value={roleId}
          onChange={(e) => setRoleId(e.target.value)}
          className="mt-1 h-9 w-full rounded bg-dc-input px-2 outline-none"
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.is_everyone ? "@everyone" : r.name}
            </option>
          ))}
        </select>
      </label>
      <div className="space-y-1">
        <p className="text-[12px] font-bold text-dc-muted uppercase">Deny</p>
        {DENY_BITS.map(({ bit, label }) => (
          <label key={bit} className="flex items-center gap-2 text-[14px]">
            <input
              type="checkbox"
              checked={(deny & (1 << bit)) !== 0}
              onChange={(e) =>
                setDeny((d) => (e.target.checked ? d | (1 << bit) : d & ~(1 << bit)))
              }
            />
            {label}
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => void save()}
          className="h-9 rounded bg-dc-blurple px-4 text-[14px] text-white"
        >
          Save Overwrite
        </button>
        <button
          type="button"
          onClick={() => void clear()}
          className="h-9 rounded px-4 text-[14px] text-dc-muted hover:bg-dc-modifier-hover"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
