import { getUser } from "@/lib/discord-data";
import { Avatar } from "./primitives";
import { Mic, MicOff, Headphones, Settings, ChevronDown } from "lucide-react";

export function UserPanel() {
  const me = getUser("me");
  return (
    <div className="flex h-[52px] shrink-0 items-center bg-[#232428] px-2">
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 rounded-[4px] px-1 py-1 transition-colors hover:bg-dc-modifier-hover"
      >
        <Avatar src={me.avatar} alt={me.name} size={32} status={me.status} ring="#232428" />
        <span className="min-w-0 text-left">
          <span className="block truncate text-[14px] leading-[18px] font-semibold text-dc-header">
            {me.name}
          </span>
          <span className="block truncate text-[12px] leading-[13px] text-dc-muted">
            {me.activity}
          </span>
        </span>
      </button>
      <div className="flex items-center">
        <button
          type="button"
          className="flex h-8 items-center gap-0.5 rounded-[4px] px-1 text-dc-red transition-colors hover:bg-dc-modifier-hover"
          title="Unmute"
        >
          <MicOff className="h-5 w-5" strokeWidth={1.9} />
          <ChevronDown className="h-3 w-3" strokeWidth={3} />
        </button>
        <button
          type="button"
          className="flex h-8 items-center gap-0.5 rounded-[4px] px-1 text-dc-muted transition-colors hover:bg-dc-modifier-hover hover:text-dc-normal"
          title="Deafen"
        >
          <Headphones className="h-5 w-5" strokeWidth={1.9} />
          <ChevronDown className="h-3 w-3" strokeWidth={3} />
        </button>
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-[4px] text-dc-muted transition-colors hover:bg-dc-modifier-hover hover:text-dc-normal"
          title="User Settings"
        >
          <Settings className="h-5 w-5" strokeWidth={1.9} />
        </button>
      </div>
    </div>
  );
}
