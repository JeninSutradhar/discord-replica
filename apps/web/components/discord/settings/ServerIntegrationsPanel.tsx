"use client";

import { useEffect, useState } from "react";

type WebhookRow = {
  id: string;
  name: string | null;
  channel_id: string;
  token_hint?: string | null;
  created_at: string;
};

export function ServerIntegrationsPanel({ serverId }: { serverId: string }) {
  const [webhooks, setWebhooks] = useState<WebhookRow[]>([]);
  const [channels, setChannels] = useState<{ id: string; name: string | null }[]>([]);
  const [channelId, setChannelId] = useState("");
  const [name, setName] = useState("Captain Hook");
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const [cRes, chRes] = await Promise.all([
      fetch(`/api/v1/servers/${serverId}/channels`),
      fetch(`/api/v1/servers/${serverId}`),
    ]);
    const cJson = await cRes.json().catch(() => ({}));
    if (cRes.ok) {
      const list = ((cJson.data ?? []) as { id: string; name: string | null; type: string }[]).filter(
        (c) => c.type === "guild_text" || c.type === "guild_announcement",
      );
      setChannels(list);
      if (!channelId && list[0]) setChannelId(list[0].id);
      if (list[0]) {
        const wRes = await fetch(`/api/v1/channels/${list[0].id}/webhooks`);
        const wJson = await wRes.json().catch(() => ({}));
        if (wRes.ok) setWebhooks(wJson.data ?? []);
      }
    }
    void chRes;
  };

  useEffect(() => {
    void load();
  }, [serverId]);

  const loadForChannel = async (id: string) => {
    setChannelId(id);
    const wRes = await fetch(`/api/v1/channels/${id}/webhooks`);
    const wJson = await wRes.json().catch(() => ({}));
    if (wRes.ok) setWebhooks(wJson.data ?? []);
    else setWebhooks([]);
  };

  const create = async () => {
    if (!channelId || !name.trim()) return;
    setError(null);
    setMsg(null);
    const res = await fetch(`/api/v1/channels/${channelId}/webhooks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to create webhook");
      return;
    }
    setMsg("Webhook created");
    await loadForChannel(channelId);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-[20px] font-bold text-dc-header">Integrations</h2>
      <p className="text-[14px] text-dc-muted">
        Manage channel webhooks for bots and external apps.
      </p>
      {error ? <p className="text-[14px] text-dc-red">{error}</p> : null}
      {msg ? <p className="text-[14px] text-dc-green">{msg}</p> : null}

      <label className="block text-[12px] font-bold text-dc-muted uppercase">Channel</label>
      <select
        value={channelId}
        onChange={(e) => void loadForChannel(e.target.value)}
        className="h-10 w-full rounded bg-dc-input px-3 text-dc-normal outline-none"
      >
        {channels.map((c) => (
          <option key={c.id} value={c.id}>
            #{c.name ?? "channel"}
          </option>
        ))}
      </select>

      <div className="divide-y divide-dc-divider rounded-[8px] bg-[#2b2d31]">
        {webhooks.map((w) => (
          <div key={w.id} className="px-3 py-2">
            <p className="text-[14px] font-medium text-dc-header">{w.name ?? "Webhook"}</p>
            <p className="text-[12px] text-dc-muted">
              {w.token_hint ? `Token …${w.token_hint}` : w.id.slice(0, 8)}
            </p>
          </div>
        ))}
        {!webhooks.length ? (
          <p className="px-3 py-6 text-center text-[14px] text-dc-muted">No webhooks in this channel.</p>
        ) : null}
      </div>

      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-9 flex-1 rounded bg-dc-input px-2 text-[14px] outline-none"
          placeholder="Webhook name"
        />
        <button
          type="button"
          onClick={() => void create()}
          className="h-9 rounded bg-dc-blurple px-3 text-[13px] text-white"
        >
          Create Webhook
        </button>
      </div>
    </div>
  );
}
