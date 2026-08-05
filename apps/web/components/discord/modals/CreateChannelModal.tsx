"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Hash, Headphones, LayoutGrid, X } from "lucide-react";
import { useDiscordApp } from "@/lib/discord-app-context";
import { cn } from "@/lib/utils";

const TYPES = [
  {
    id: "text" as const,
    label: "Text",
    desc: "Send messages, images, GIFs, emoji, opinions, and puns",
    Icon: Hash,
  },
  {
    id: "voice" as const,
    label: "Voice",
    desc: "Hang out together with voice, video, and screen share",
    Icon: Headphones,
  },
  {
    id: "forum" as const,
    label: "Forum",
    desc: "Create a space for organized discussion",
    Icon: LayoutGrid,
  },
];

export function CreateChannelModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"text" | "voice" | "forum">("text");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { createChannelServerId, createChannelParentId, loadServerChannels, closeModal } =
    useDiscordApp();
  const router = useRouter();

  const submit = async () => {
    if (!createChannelServerId || !name.trim() || busy) return;
    setBusy(true);
    setError(null);
    const type =
      kind === "voice" ? "guild_voice" : kind === "forum" ? "guild_forum" : "guild_text";
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-_]/g, "");
    const body: Record<string, unknown> = { name: slug || name.trim(), type };
    if (
      createChannelParentId &&
      !["text", "voice", "uncategorized"].includes(createChannelParentId)
    ) {
      body.parent_id = createChannelParentId;
    }
    try {
      const res = await fetch(`/api/v1/servers/${createChannelServerId}/channels`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error?.message ?? "Could not create channel");
        setBusy(false);
        return;
      }
      await loadServerChannels(createChannelServerId);
      closeModal();
      if (kind !== "voice") {
        router.push(`/channels/${createChannelServerId}/${json.data.id}`);
      }
    } catch {
      setError("Could not create channel");
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-[440px] rounded-[8px] bg-[#313338] p-4 pt-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between">
          <h2 className="text-[20px] font-bold text-dc-header">Create Channel</h2>
          <button type="button" onClick={onClose} className="text-dc-muted hover:text-dc-header">
            <X className="h-6 w-6" />
          </button>
        </div>

        <p className="mt-4 text-[12px] font-bold tracking-wide text-dc-header uppercase">
          Channel Type
        </p>
        <div className="mt-2 space-y-2">
          {TYPES.map(({ id, label, desc, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setKind(id)}
              className={cn(
                "flex w-full items-start gap-3 rounded-[4px] px-3 py-2.5 text-left transition-colors",
                kind === id
                  ? "bg-dc-blurple/25 ring-1 ring-dc-blurple"
                  : "bg-[#2b2d31] hover:bg-dc-modifier-hover",
              )}
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-dc-muted" strokeWidth={2} />
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold text-dc-header">{label}</span>
                <span className="block text-[13px] text-dc-muted">{desc}</span>
              </span>
            </button>
          ))}
        </div>

        <label className="mt-4 block text-[12px] font-bold tracking-wide text-dc-header uppercase">
          Channel Name
        </label>
        <div className="mt-2 flex h-10 items-center rounded-[4px] bg-[#1e1f22] px-3">
          <span className="mr-1 text-[16px] text-dc-muted">{kind === "voice" ? "" : "#"}</span>
          {kind === "voice" ? (
            <Headphones className="mr-1.5 h-4 w-4 text-dc-muted" />
          ) : null}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void submit();
            }}
            placeholder="new-channel"
            autoFocus
            className="h-full w-full bg-transparent text-[16px] text-dc-normal outline-none placeholder:text-dc-faint"
          />
        </div>

        {error ? <p className="mt-3 text-[13px] text-dc-red">{error}</p> : null}

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="h-10 px-4 text-dc-header hover:underline">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={!name.trim() || busy}
            className="h-10 rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white hover:bg-dc-blurple-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Creating…" : "Create Channel"}
          </button>
        </div>
      </div>
    </div>
  );
}
