import { useDiscordApp } from "@/lib/discord-app-context";
import type { Status } from "@/lib/discord-data";
import { statusColor } from "../primitives";
import { X } from "lucide-react";

const statuses: { id: Status; api: string; label: string; desc: string }[] = [
  { id: "online", api: "online", label: "Online", desc: "Ready to chat" },
  { id: "idle", api: "idle", label: "Idle", desc: "Away from keyboard" },
  { id: "dnd", api: "dnd", label: "Do Not Disturb", desc: "You will not receive notifications" },
  { id: "offline", api: "invisible", label: "Invisible", desc: "Appear offline" },
];

export function StatusPicker({ onClose }: { onClose: () => void }) {
  const { myStatus, setMyStatus, customStatus, setCustomStatus } = useDiscordApp();

  const pick = async (s: (typeof statuses)[number]) => {
    setMyStatus(s.id);
    onClose();
    await fetch("/api/v1/users/me/status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: s.api,
        custom_status: customStatus || null,
      }),
    });
  };

  const saveCustom = async () => {
    await fetch("/api/v1/users/me/status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: myStatus === "offline" ? "invisible" : myStatus,
        custom_status: customStatus || null,
      }),
    });
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-start bg-black/40 p-4 pb-16 pl-20"
      onClick={onClose}
    >
      <div
        className="w-[300px] overflow-hidden rounded-[8px] bg-[#111214] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-dc-divider px-3 py-2">
          <span className="text-[12px] font-bold text-dc-muted uppercase">Set Status</span>
          <button type="button" onClick={onClose}>
            <X className="h-4 w-4 text-dc-muted" />
          </button>
        </div>
        {statuses.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => void pick(s)}
            className={`flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-dc-modifier-hover ${myStatus === s.id ? "bg-dc-modifier-selected" : ""}`}
          >
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: statusColor[s.id] }} />
            <span>
              <span className="block text-[14px] font-semibold text-dc-header">{s.label}</span>
              <span className="block text-[12px] text-dc-muted">{s.desc}</span>
            </span>
          </button>
        ))}
        <div className="border-t border-dc-divider p-3">
          <label className="text-[12px] font-bold text-dc-muted uppercase">Custom Status</label>
          <input
            value={customStatus}
            onChange={(e) => setCustomStatus(e.target.value)}
            onBlur={() => void saveCustom()}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void saveCustom().then(onClose);
              }
            }}
            className="mt-2 h-9 w-full rounded-[4px] bg-[#1e1f22] px-2 text-[14px] text-dc-normal outline-none"
            placeholder="What's happening?"
          />
        </div>
      </div>
    </div>
  );
}
