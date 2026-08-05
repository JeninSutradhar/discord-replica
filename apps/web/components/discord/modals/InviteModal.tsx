"use client";

import { useEffect, useState } from "react";
import { useDiscordApp } from "@/lib/discord-app-context";
import { X } from "lucide-react";

export function InviteModal({ onClose }: { onClose: () => void }) {
  const { inviteServerId, servers } = useDiscordApp();
  const server = servers.find((s) => s.id === inviteServerId) ?? servers[0];
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!server) return;
    const channelId =
      server.groups.flatMap((g) => g.channels).find((c) => c.kind === "text")?.id ??
      null;
    if (!channelId) {
      setError("Select a text channel first");
      return;
    }
    let cancelled = false;
    setLoading(true);
    void (async () => {
      const res = await fetch(`/api/v1/channels/${channelId}/invites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ max_age: 86400 * 7 }),
      });
      const json = await res.json().catch(() => ({}));
      if (cancelled) return;
      setLoading(false);
      if (!res.ok) {
        setError(json.error?.message ?? "Failed to create invite");
        return;
      }
      setLink(`${window.location.origin}/invite/${json.data.code}`);
    })();
    return () => {
      cancelled = true;
    };
  }, [server]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-[440px] rounded-[8px] bg-[#313338] p-4 pt-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <h2 className="text-[20px] font-bold text-dc-header">
            Invite friends to {server?.name}
          </h2>
          <button type="button" onClick={onClose} className="text-dc-muted hover:text-dc-header">
            <X className="h-6 w-6" />
          </button>
        </div>
        {error ? <p className="mt-3 text-[14px] text-dc-red">{error}</p> : null}
        <p className="mt-4 text-[12px] font-bold tracking-wide text-dc-header uppercase">
          Or send a server invite link to a friend
        </p>
        <div className="mt-2 flex gap-2">
          <input
            readOnly
            value={loading ? "Creating invite…" : link}
            className="h-10 flex-1 rounded-[4px] bg-[#1e1f22] px-3 text-[14px] text-dc-normal"
          />
          <button
            type="button"
            disabled={!link}
            onClick={() => navigator.clipboard?.writeText(link)}
            className="h-10 rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white hover:bg-dc-blurple-hover disabled:opacity-60"
          >
            Copy
          </button>
        </div>
        <p className="mt-2 text-[12px] text-dc-muted">Your invite link expires in 7 days.</p>
      </div>
    </div>
  );
}
