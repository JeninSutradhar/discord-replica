import { Link } from "@tanstack/react-router";
import { getUser } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import { Avatar } from "./primitives";
import { Mic, MicOff, Headphones, HeadphoneOff, Settings, ChevronDown, PhoneOff, Signal } from "lucide-react";

export function UserPanel() {
  const me = getUser("me");
  const {
    muted,
    deafened,
    setMuted,
    setDeafened,
    voiceChannel,
    leaveVoice,
    servers,
    openModal,
    customStatus,
    myStatus,
  } = useDiscordApp();

  const voiceServer = voiceChannel
    ? servers.find((s) => s.id === voiceChannel.serverId)
    : null;
  const voiceCh = voiceServer?.groups
    .flatMap((g) => g.channels)
    .find((c) => c.id === voiceChannel?.channelId);

  return (
    <div className="shrink-0 bg-[#232428]">
      {voiceChannel && voiceCh && (
        <div className="border-b border-black/20 px-2 py-2">
          <div className="flex items-center gap-2 px-1">
            <Signal className="h-4 w-4 text-dc-green" strokeWidth={2} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold text-dc-green">Voice Connected</p>
              <p className="truncate text-[12px] text-dc-muted">
                {voiceCh.name} / {voiceServer?.name}
              </p>
            </div>
            <button
              type="button"
              onClick={leaveVoice}
              className="flex h-8 w-8 items-center justify-center rounded-[4px] text-dc-muted hover:bg-dc-modifier-hover hover:text-dc-header"
              title="Disconnect"
            >
              <PhoneOff className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      )}
      <div className="flex h-[52px] items-center px-2">
        <button
          type="button"
          onClick={() => openModal("status")}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-[4px] px-1 py-1 transition-colors hover:bg-dc-modifier-hover"
        >
          <Avatar src={me.avatar} alt={me.name} size={32} status={myStatus} ring="#232428" />
          <span className="min-w-0 text-left">
            <span className="block truncate text-[14px] leading-[18px] font-semibold text-dc-header">
              {me.name}
            </span>
            <span className="block truncate text-[12px] leading-[13px] text-dc-muted">
              {customStatus}
            </span>
          </span>
        </button>
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            className={`flex h-8 items-center gap-0.5 rounded-[4px] px-1 transition-colors hover:bg-dc-modifier-hover ${muted ? "text-dc-red" : "text-dc-muted hover:text-dc-normal"}`}
            title={muted ? "Unmute" : "Mute"}
          >
            {muted ? (
              <MicOff className="h-5 w-5" strokeWidth={1.9} />
            ) : (
              <Mic className="h-5 w-5" strokeWidth={1.9} />
            )}
            <ChevronDown className="h-3 w-3" strokeWidth={3} />
          </button>
          <button
            type="button"
            onClick={() => setDeafened(!deafened)}
            className={`flex h-8 items-center gap-0.5 rounded-[4px] px-1 transition-colors hover:bg-dc-modifier-hover ${deafened ? "text-dc-red" : "text-dc-muted hover:text-dc-normal"}`}
            title={deafened ? "Undeafen" : "Deafen"}
          >
            {deafened ? (
              <HeadphoneOff className="h-5 w-5" strokeWidth={1.9} />
            ) : (
              <Headphones className="h-5 w-5" strokeWidth={1.9} />
            )}
            <ChevronDown className="h-3 w-3" strokeWidth={3} />
          </button>
          <Link
            to="/settings/$section"
            params={{ section: "account" }}
            className="flex h-8 w-8 items-center justify-center rounded-[4px] text-dc-muted transition-colors hover:bg-dc-modifier-hover hover:text-dc-normal"
            title="User Settings"
          >
            <Settings className="h-5 w-5" strokeWidth={1.9} />
          </Link>
        </div>
      </div>
    </div>
  );
}
