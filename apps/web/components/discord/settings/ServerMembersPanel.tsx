"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { resolveAvatarUrl } from "@/features/uploads/avatar";
import { Avatar } from "../primitives";

type MemberRow = {
  user_id: string;
  nickname: string | null;
  joined_at: string;
  communication_disabled_until: string | null;
  user: {
    id: string;
    username: string | null;
    display_name: string;
    avatar_url: string | null;
    status: string;
  };
};

export function ServerMembersPanel({ serverId }: { serverId: string }) {
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch(`/api/v1/servers/${serverId}/members?limit=200`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to load members");
      return;
    }
    setMembers(json.data ?? []);
  };

  useEffect(() => {
    void load();
  }, [serverId]);

  const kick = async (userId: string) => {
    if (!window.confirm("Kick this member?")) return;
    setBusy(userId);
    setError(null);
    try {
      const res = await fetch(`/api/v1/servers/${serverId}/members/${userId}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Kick failed");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kick failed");
    } finally {
      setBusy(null);
    }
  };

  const timeout = async (userId: string) => {
    setBusy(userId);
    setError(null);
    const until = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    try {
      const res = await fetch(`/api/v1/servers/${serverId}/members/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ communication_disabled_until: until }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Timeout failed");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Timeout failed");
    } finally {
      setBusy(null);
    }
  };

  const filtered = members.filter((m) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      m.user.display_name.toLowerCase().includes(q) ||
      (m.user.username ?? "").toLowerCase().includes(q) ||
      (m.nickname ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <h2 className="text-[20px] font-bold text-dc-header">Members</h2>
      <p className="text-[14px] text-dc-muted">{members.length} members</p>
      {error ? <p className="text-[14px] text-dc-red">{error}</p> : null}
      <div className="flex h-9 items-center gap-2 rounded bg-dc-input px-2">
        <Search className="h-4 w-4 text-dc-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search members"
          className="h-full flex-1 bg-transparent text-[14px] outline-none"
        />
      </div>
      <div className="divide-y divide-dc-divider rounded-[8px] bg-[#2b2d31]">
        {filtered.map((m) => {
          const name = m.nickname ?? m.user.display_name;
          const timedOut =
            m.communication_disabled_until &&
            new Date(m.communication_disabled_until) > new Date();
          return (
            <div key={m.user_id} className="flex items-center gap-3 px-3 py-2">
              <Avatar
                src={resolveAvatarUrl(m.user.avatar_url, m.user.username ?? m.user.id)}
                alt={name}
                size={32}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium text-dc-header">{name}</p>
                <p className="truncate text-[12px] text-dc-muted">
                  @{m.user.username ?? "user"}
                  {timedOut ? " · Timed out" : ""}
                </p>
              </div>
              <button
                type="button"
                disabled={busy === m.user_id}
                onClick={() => void timeout(m.user_id)}
                className="h-7 rounded px-2 text-[12px] text-dc-muted hover:bg-dc-modifier-hover hover:text-dc-header disabled:opacity-50"
              >
                Timeout 1h
              </button>
              <button
                type="button"
                disabled={busy === m.user_id}
                onClick={() => void kick(m.user_id)}
                className="h-7 rounded px-2 text-[12px] text-dc-red hover:bg-dc-red hover:text-white disabled:opacity-50"
              >
                Kick
              </button>
            </div>
          );
        })}
        {!filtered.length ? (
          <p className="px-3 py-8 text-center text-[14px] text-dc-muted">No members found.</p>
        ) : null}
      </div>
    </div>
  );
}
