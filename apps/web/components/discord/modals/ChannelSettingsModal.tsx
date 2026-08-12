"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { useDiscordApp } from "@/lib/discord-app-context";

export function ChannelSettingsModal({ onClose }: { onClose: () => void }) {
  const { channelSettingsId, servers, loadServerChannels, closeModal } = useDiscordApp();
  const router = useRouter();

  const found = useMemo(() => {
    for (const s of servers) {
      for (const g of s.groups) {
        const ch = g.channels.find((c) => c.id === channelSettingsId);
        if (ch) return { server: s, channel: ch };
      }
    }
    return null;
  }, [servers, channelSettingsId]);

  const [name, setName] = useState("");
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (found) {
      setName(found.channel.name);
      setTopic(found.channel.topic ?? "");
    }
  }, [found]);

  if (!found || !channelSettingsId) {
    return null;
  }

  const { server, channel } = found;

  const save = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/v1/channels/${channelSettingsId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim().toLowerCase().replace(/\s+/g, "-"),
        topic: topic.trim() || null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error?.message ?? "Could not update channel");
      return;
    }
    await loadServerChannels(server.id);
    closeModal();
  };

  const remove = async () => {
    if (busy) return;
    if (!window.confirm(`Delete #${channel.name}? This cannot be undone.`)) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/v1/channels/${channelSettingsId}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error?.message ?? "Could not delete channel");
      return;
    }
    await loadServerChannels(server.id);
    closeModal();
    const fallback = server.groups.flatMap((g) => g.channels).find((c) => c.id !== channel.id);
    if (fallback) {
      router.push(`/channels/${server.id}/${fallback.id}`);
    } else {
      router.push("/channels/@me");
    }
  };

  const move = async (dir: -1 | 1) => {
    const flat = server.groups.flatMap((g) => g.channels);
    const idx = flat.findIndex((c) => c.id === channel.id);
    const swap = flat[idx + dir];
    if (!swap || idx < 0) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/v1/servers/${server.id}/channels/positions`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        positions: [
          { id: channel.id, position: idx + dir },
          { id: swap.id, position: idx },
        ],
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error?.message ?? "Could not reorder channel");
      return;
    }
    await loadServerChannels(server.id);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-[440px] rounded-[8px] bg-[#313338] p-4 pt-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between">
          <h2 className="text-[20px] font-bold text-dc-header">Channel Settings</h2>
          <button type="button" onClick={onClose} className="text-dc-muted hover:text-dc-header">
            <X className="h-6 w-6" />
          </button>
        </div>

        <label className="mt-4 block text-[12px] font-bold tracking-wide text-dc-header uppercase">
          Channel Name
        </label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-[16px] text-dc-normal outline-none"
        />

        {channel.kind !== "voice" ? (
          <>
            <label className="mt-4 block text-[12px] font-bold tracking-wide text-dc-header uppercase">
              Topic
            </label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              rows={3}
              placeholder="Let everyone know how to use this channel"
              className="mt-2 w-full resize-none rounded-[4px] bg-[#1e1f22] px-3 py-2 text-[16px] text-dc-normal outline-none"
            />
          </>
        ) : null}

        {error ? <p className="mt-3 text-[13px] text-dc-red">{error}</p> : null}

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void move(-1)}
            className="h-8 rounded bg-[#4e5058] px-3 text-[12px] text-white hover:bg-[#6d6f78] disabled:opacity-50"
          >
            Move Up
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void move(1)}
            className="h-8 rounded bg-[#4e5058] px-3 text-[12px] text-white hover:bg-[#6d6f78] disabled:opacity-50"
          >
            Move Down
          </button>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => void remove()}
            disabled={busy}
            className="h-10 rounded-[3px] px-3 text-[14px] font-medium text-dc-red hover:underline disabled:opacity-50"
          >
            Delete Channel
          </button>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="h-10 px-4 text-dc-header hover:underline">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={!name.trim() || busy}
              className="h-10 rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white hover:bg-dc-blurple-hover disabled:opacity-50"
            >
              {busy ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
