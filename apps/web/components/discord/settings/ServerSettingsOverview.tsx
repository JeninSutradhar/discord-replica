"use client";

import { useEffect, useState } from "react";

type ServerDetail = {
  id: string;
  name: string;
  description: string | null;
  verification_level: number;
  preferred_locale?: string;
  is_discoverable?: boolean;
  owner_id?: string;
};

export function ServerSettingsOverview({ serverId }: { serverId: string }) {
  const [server, setServer] = useState<ServerDetail | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [discoverable, setDiscoverable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [members, setMembers] = useState<{ user: { id: string; display_name: string; username: string } }[]>(
    [],
  );
  const [transferTo, setTransferTo] = useState("");
  const [transferMsg, setTransferMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [sRes, mRes] = await Promise.all([
        fetch(`/api/v1/servers/${serverId}`),
        fetch(`/api/v1/servers/${serverId}/members`),
      ]);
      const json = await sRes.json().catch(() => ({}));
      const mJson = await mRes.json().catch(() => ({}));
      if (cancelled) return;
      if (!sRes.ok) {
        setError(json.error?.message ?? "Failed to load server");
        return;
      }
      const data = json.data as ServerDetail;
      setServer(data);
      setName(data.name);
      setDescription(data.description ?? "");
      setDiscoverable(!!data.is_discoverable);
      if (mRes.ok) {
        const list = (mJson.data ?? []) as typeof members;
        setMembers(list.filter((m) => m.user.id !== data.owner_id));
        if (list[0] && list[0].user.id !== data.owner_id) {
          setTransferTo(list.find((m) => m.user.id !== data.owner_id)?.user.id ?? "");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [serverId]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSaved(false);
    const res = await fetch(`/api/v1/servers/${serverId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description: description.trim() ? description : null,
        is_discoverable: discoverable,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to save");
      return;
    }
    setServer(json.data);
    setSaved(true);
  };

  if (!server && !error) {
    return <p className="text-dc-muted">Loading…</p>;
  }

  return (
    <form onSubmit={save} className="mx-auto w-full max-w-lg space-y-4">
      <h2 className="text-[20px] font-semibold text-dc-header">Overview</h2>
      {error ? <p className="text-[14px] text-dc-red">{error}</p> : null}
      {saved ? <p className="text-[14px] text-dc-green">Saved</p> : null}
      <label className="block text-[12px] font-bold text-dc-muted uppercase">
        Server Name
        <input
          required
          minLength={2}
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-dc-normal outline-none"
        />
      </label>
      <label className="block text-[12px] font-bold text-dc-muted uppercase">
        Description
        <textarea
          maxLength={1000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className="mt-2 w-full rounded-[4px] bg-[#1e1f22] px-3 py-2 text-dc-normal outline-none"
        />
      </label>
      <label className="flex items-center gap-2 text-[14px] text-dc-normal">
        <input
          type="checkbox"
          checked={discoverable}
          onChange={(e) => setDiscoverable(e.target.checked)}
        />
        Show this server in Discover
      </label>
      <button
        type="submit"
        disabled={loading}
        className="h-10 rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white hover:bg-dc-blurple-hover disabled:opacity-60"
      >
        {loading ? "Saving…" : "Save Changes"}
      </button>

      {members.length > 0 ? (
        <div className="border-t border-dc-divider pt-4">
          <h3 className="mb-2 text-[12px] font-bold text-dc-muted uppercase">Transfer Ownership</h3>
          {transferMsg ? <p className="mb-2 text-[13px] text-dc-green">{transferMsg}</p> : null}
          <div className="flex gap-2">
            <select
              value={transferTo}
              onChange={(e) => setTransferTo(e.target.value)}
              className="h-9 flex-1 rounded bg-[#1e1f22] px-2 text-[14px]"
            >
              {members.map((m) => (
                <option key={m.user.id} value={m.user.id}>
                  {m.user.display_name} (@{m.user.username})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="h-9 rounded bg-dc-red px-3 text-[13px] text-white"
              onClick={() => {
                void (async () => {
                  setTransferMsg(null);
                  const res = await fetch(`/api/v1/servers/${serverId}/transfer`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ user_id: transferTo }),
                  });
                  const json = await res.json().catch(() => ({}));
                  if (!res.ok) {
                    setError(json.error?.message ?? "Transfer failed");
                    return;
                  }
                  setTransferMsg("Ownership transferred");
                  setServer((s) => (s ? { ...s, owner_id: transferTo } : s));
                })();
              }}
            >
              Transfer
            </button>
          </div>
        </div>
      ) : null}
    </form>
  );
}
