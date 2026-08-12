import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useDiscordApp } from "@/lib/discord-app-context";
import { X } from "lucide-react";

export function CreateChannelModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"text" | "voice" | "forum">("text");
  const { createChannelServerId, addChannel } = useDiscordApp();
  const navigate = useNavigate();

  const submit = () => {
    if (!createChannelServerId || !name.trim()) return;
    const id = name
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");
    addChannel(createChannelServerId, { id, name: name.trim().toLowerCase(), kind });
    onClose();
    if (kind !== "voice") {
      navigate({
        to: "/channels/$serverId/$channelId",
        params: { serverId: createChannelServerId, channelId: id },
      });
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
        <p className="mt-4 text-[12px] font-bold text-dc-header uppercase">Channel Type</p>
        <div className="mt-2 space-y-2">
          {(
            [
              ["text", "Text", "Send messages, images, GIFs, emoji, opinions, and puns"],
              ["voice", "Voice", "Hang out together with voice, video, and screen share"],
              ["forum", "Forum", "Create a space for organized discussion"],
            ] as const
          ).map(([k, label, desc]) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`flex w-full flex-col rounded-[4px] px-3 py-2 text-left ${kind === k ? "bg-dc-blurple/30 ring-1 ring-dc-blurple" : "bg-[#2b2d31]"}`}
            >
              <span className="text-[16px] font-semibold text-dc-header">{label}</span>
              <span className="text-[13px] text-dc-muted">{desc}</span>
            </button>
          ))}
        </div>
        <label className="mt-4 block text-[12px] font-bold text-dc-header uppercase">
          Channel Name
        </label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="new-channel"
          className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-[16px] text-dc-normal outline-none"
        />
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="h-10 px-4 text-dc-header hover:underline">
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            className="h-10 rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white hover:bg-dc-blurple-hover"
          >
            Create Channel
          </button>
        </div>
      </div>
    </div>
  );
}
