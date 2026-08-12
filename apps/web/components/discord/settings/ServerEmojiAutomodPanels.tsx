"use client";

import { useEffect, useState } from "react";

export function ServerEmojiPanel({ serverId }: { serverId: string }) {
  const [emojis, setEmojis] = useState<{ id: string; name: string; media_path: string }[]>([]);
  const [name, setName] = useState("");
  const [path, setPath] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch(`/api/v1/servers/${serverId}/emojis`);
    const json = await res.json().catch(() => ({}));
    if (res.ok) setEmojis(json.data ?? []);
  };

  useEffect(() => {
    void load();
  }, [serverId]);

  const create = async () => {
    setError(null);
    const res = await fetch(`/api/v1/servers/${serverId}/emojis`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), media_path: path.trim() || `${serverId}/${name}.png` }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error?.message ?? "Failed");
      return;
    }
    setName("");
    setPath("");
    setMsg("Emoji created");
    await load();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-[20px] font-bold text-dc-header">Emoji</h2>
      {error ? <p className="text-dc-red text-[14px]">{error}</p> : null}
      {msg ? <p className="text-dc-green text-[14px]">{msg}</p> : null}
      <div className="flex flex-wrap gap-2">
        {emojis.map((e) => (
          <span key={e.id} className="rounded bg-[#1e1f22] px-2 py-1 text-[13px]">
            :{e.name}:
          </span>
        ))}
        {!emojis.length ? <p className="text-dc-muted text-[14px]">No custom emoji yet.</p> : null}
      </div>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="name"
          className="h-9 rounded bg-dc-input px-2 text-[14px]"
        />
        <input
          value={path}
          onChange={(e) => setPath(e.target.value)}
          placeholder="storage path (optional)"
          className="h-9 flex-1 rounded bg-dc-input px-2 text-[14px]"
        />
        <button type="button" onClick={() => void create()} className="h-9 rounded bg-dc-blurple px-3 text-white text-[13px]">
          Add
        </button>
      </div>
    </div>
  );
}

export function ServerAutomodPanel({ serverId }: { serverId: string }) {
  const [rules, setRules] = useState<{ id: string; name: string; enabled: boolean; trigger_metadata: { keyword_filter?: string[] } }[]>([]);
  const [keyword, setKeyword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch(`/api/v1/servers/${serverId}/automod/rules`);
    const json = await res.json().catch(() => ({}));
    if (res.ok) setRules(json.data ?? []);
  };

  useEffect(() => {
    void load();
  }, [serverId]);

  const add = async () => {
    if (!keyword.trim()) return;
    setError(null);
    const res = await fetch(`/api/v1/servers/${serverId}/automod/rules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `Block "${keyword.trim()}"`,
        trigger_metadata: { keyword_filter: [keyword.trim()] },
        actions: [{ type: "block" }],
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error?.message ?? "Failed");
      return;
    }
    setKeyword("");
    await load();
  };

  const toggle = async (ruleId: string, enabled: boolean) => {
    setError(null);
    const res = await fetch(`/api/v1/servers/${serverId}/automod/rules/${ruleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error?.message ?? "Failed to update");
      return;
    }
    await load();
  };

  const remove = async (ruleId: string) => {
    if (!window.confirm("Delete this AutoMod rule?")) return;
    const res = await fetch(`/api/v1/servers/${serverId}/automod/rules/${ruleId}`, {
      method: "DELETE",
    });
    if (!res.ok && res.status !== 204) {
      const json = await res.json().catch(() => ({}));
      setError(json.error?.message ?? "Failed to delete");
      return;
    }
    await load();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-[20px] font-bold text-dc-header">AutoMod</h2>
      {error ? <p className="text-dc-red text-[14px]">{error}</p> : null}
      <p className="text-[14px] text-dc-muted">Keyword rules block matching messages on send.</p>
      <ul className="space-y-1">
        {rules.map((r) => (
          <li
            key={r.id}
            className="flex items-center gap-2 rounded bg-[#1e1f22] px-3 py-2 text-[13px]"
          >
            <span className="min-w-0 flex-1 truncate">
              {r.name} — {(r.trigger_metadata?.keyword_filter ?? []).join(", ")}
            </span>
            <button
              type="button"
              onClick={() => void toggle(r.id, !r.enabled)}
              className={`h-7 rounded px-2 text-[12px] ${
                r.enabled ? "bg-dc-green/20 text-dc-green" : "bg-[#3f4147] text-dc-muted"
              }`}
            >
              {r.enabled ? "On" : "Off"}
            </button>
            <button
              type="button"
              onClick={() => void remove(r.id)}
              className="h-7 rounded px-2 text-[12px] text-dc-red hover:bg-dc-red hover:text-white"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="blocked keyword"
          className="h-9 flex-1 rounded bg-dc-input px-2 text-[14px]"
        />
        <button type="button" onClick={() => void add()} className="h-9 rounded bg-dc-blurple px-3 text-white text-[13px]">
          Add rule
        </button>
      </div>
    </div>
  );
}
