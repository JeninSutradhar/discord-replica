"use client";

import { useEffect, useState } from "react";

type Member = {
  user: { id: string; username: string; display_name: string };
  roles: string[];
};

type Ban = {
  user: { id: string; username?: string; display_name?: string };
  reason: string | null;
};

type Audit = {
  id: string;
  action_type: number;
  target_id: string | null;
  reason: string | null;
  created_at: string;
};

export function ServerModerationPanel({ serverId }: { serverId: string }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [bans, setBans] = useState<Ban[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = async () => {
    const [mRes, bRes] = await Promise.all([
      fetch(`/api/v1/servers/${serverId}/members`),
      fetch(`/api/v1/servers/${serverId}/bans`),
    ]);
    const mJson = await mRes.json().catch(() => ({}));
    const bJson = await bRes.json().catch(() => ({}));
    if (mRes.ok) setMembers(mJson.data ?? []);
    if (bRes.ok) setBans(bJson.data ?? []);
  };

  useEffect(() => {
    void load();
  }, [serverId]);

  const kick = async (userId: string) => {
    setError(null);
    const res = await fetch(`/api/v1/servers/${serverId}/members/${userId}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error?.message ?? "Kick failed");
      return;
    }
    setMessage("Member kicked");
    await load();
  };

  const ban = async (userId: string) => {
    setError(null);
    const res = await fetch(`/api/v1/servers/${serverId}/bans/${userId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Banned via settings" }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error?.message ?? "Ban failed");
      return;
    }
    setMessage("Member banned");
    await load();
  };

  const timeout = async (userId: string) => {
    setError(null);
    const until = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const res = await fetch(`/api/v1/servers/${serverId}/members/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ communication_disabled_until: until }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error?.message ?? "Timeout failed");
      return;
    }
    setMessage("Member timed out for 10 minutes");
    await load();
  };

  const unban = async (userId: string) => {
    const res = await fetch(`/api/v1/servers/${serverId}/bans/${userId}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error?.message ?? "Unban failed");
      return;
    }
    setMessage("User unbanned");
    await load();
  };

  return (
    <div className="space-y-6">
      <h2 className="text-[20px] font-bold text-dc-header">Safety Setup</h2>
      {error ? <p className="text-[14px] text-dc-red">{error}</p> : null}
      {message ? <p className="text-[14px] text-dc-green">{message}</p> : null}
      <section>
        <h3 className="mb-2 text-[12px] font-bold text-dc-muted uppercase">Members</h3>
        <div className="space-y-1">
          {members.map((m) => (
            <div
              key={m.user.id}
              className="flex items-center justify-between rounded-[4px] px-2 py-1.5 hover:bg-dc-modifier-hover"
            >
              <span className="text-[14px]">
                {m.user.display_name}{" "}
                <span className="text-dc-muted">@{m.user.username}</span>
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void kick(m.user.id)}
                  className="text-[12px] text-dc-muted hover:text-dc-header"
                >
                  Kick
                </button>
                <button
                  type="button"
                  onClick={() => void timeout(m.user.id)}
                  className="text-[12px] text-dc-muted hover:text-dc-header"
                >
                  Timeout 10m
                </button>
                <button
                  type="button"
                  onClick={() => void ban(m.user.id)}
                  className="text-[12px] text-dc-red hover:underline"
                >
                  Ban
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3 className="mb-2 text-[12px] font-bold text-dc-muted uppercase">Bans</h3>
        {!bans.length ? (
          <p className="text-[14px] text-dc-muted">No bans.</p>
        ) : (
          bans.map((b) => (
            <div key={b.user.id} className="flex items-center justify-between py-1">
              <span className="text-[14px]">
                {b.user.display_name ?? b.user.username ?? b.user.id}
                {b.reason ? ` — ${b.reason}` : ""}
              </span>
              <button
                type="button"
                onClick={() => void unban(b.user.id)}
                className="text-[12px] text-dc-link"
              >
                Unban
              </button>
            </div>
          ))
        )}
      </section>
      <ModerationCasesSection serverId={serverId} />
    </div>
  );
}

function ModerationCasesSection({ serverId }: { serverId: string }) {
  const [cases, setCases] = useState<
    { id: string; action: string; reason: string | null; created_at: string; target_user_id?: string }[]
  >([]);

  useEffect(() => {
    void (async () => {
      const res = await fetch(`/api/v1/servers/${serverId}/moderation/cases`);
      const json = await res.json().catch(() => ({}));
      if (res.ok) setCases(json.data ?? []);
    })();
  }, [serverId]);

  return (
    <section>
      <h3 className="mb-2 text-[12px] font-bold text-dc-muted uppercase">Moderation Cases</h3>
      {!cases.length ? (
        <p className="text-[14px] text-dc-muted">No moderation cases yet.</p>
      ) : (
        <ul className="space-y-1">
          {cases.slice(0, 20).map((c) => (
            <li key={c.id} className="rounded bg-[#1e1f22] px-3 py-2 text-[13px]">
              <span className="font-semibold capitalize">{c.action}</span>
              {c.reason ? ` — ${c.reason}` : ""}
              <span className="ml-2 text-dc-muted">
                {new Date(c.created_at).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ServerAuditPanel({ serverId }: { serverId: string }) {
  const [entries, setEntries] = useState<Audit[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const res = await fetch(`/api/v1/servers/${serverId}/audit-log`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error?.message ?? "Failed to load audit log");
        return;
      }
      setEntries(json.data ?? []);
    })();
  }, [serverId]);

  const actionLabel = (type: number) => {
    const map: Record<number, string> = {
      1: "Server Update",
      10: "Channel Create",
      11: "Channel Update",
      12: "Channel Delete",
      20: "Member Kick",
      22: "Member Ban",
      23: "Member Unban",
      24: "Member Update",
      30: "Role Create",
      31: "Role Update",
      32: "Role Delete",
      40: "Invite Create",
      42: "Invite Delete",
      72: "Message Delete",
      74: "Message Pin",
      75: "Message Unpin",
    };
    return map[type] ?? `Action ${type}`;
  };

  return (
    <div className="space-y-4">
      <h2 className="text-[20px] font-bold text-dc-header">Audit Log</h2>
      {error ? <p className="text-[14px] text-dc-red">{error}</p> : null}
      {!entries.length && !error ? (
        <p className="text-dc-muted">No audit entries yet.</p>
      ) : (
        <ul className="space-y-2">
          {entries.map((e) => (
            <li key={e.id} className="rounded bg-[#1e1f22] px-3 py-2 text-[13px]">
              <span className="font-semibold">{actionLabel(e.action_type)}</span>
              {e.target_id ? ` → ${e.target_id.slice(0, 8)}…` : ""}
              {e.reason ? ` — ${e.reason}` : ""}
              <span className="ml-2 text-dc-muted">
                {new Date(e.created_at).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
