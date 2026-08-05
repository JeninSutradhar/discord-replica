"use client";

import type { Server } from "@/lib/discord-data";
import { getUser } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import { Avatar, ChannelIcon } from "../primitives";
import { PhoneOff, ScreenShare, Video, Mic, MicOff, Headphones, HeadphoneOff } from "lucide-react";

export function VoiceStage({ server, channelId }: { server: Server; channelId: string }) {
  const {
    leaveVoice,
    muted,
    deafened,
    setMuted,
    setDeafened,
    joinVoice,
    voiceChannel,
    voiceLinkStatus,
    voiceError,
    voiceRemoteIds,
    me,
  } = useDiscordApp();
  const channel = server.groups.flatMap((g) => g.channels).find((c) => c.id === channelId);
  const connected =
    voiceChannel?.serverId === server.id && voiceChannel.channelId === channelId;

  const participants = connected
    ? [me?.id ?? "me", ...voiceRemoteIds.filter((id) => id !== me?.id)]
    : [];

  if (!connected) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-dc-chat">
        <ChannelIcon kind="voice" className="h-16 w-16 text-dc-muted" />
        <h2 className="text-[24px] font-bold text-dc-header">{channel?.name ?? "Voice"}</h2>
        <p className="text-dc-muted">No one is currently in this voice channel.</p>
        <button
          type="button"
          onClick={() => joinVoice(server.id, channelId)}
          className="h-10 rounded-[3px] bg-dc-green px-6 text-[14px] font-medium text-white hover:brightness-110"
        >
          Join Voice
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col bg-[#1e1f22]">
      <header className="flex h-12 items-center gap-2 px-4 shadow-[0_1px_0_rgba(0,0,0,0.2)]">
        <ChannelIcon kind="voice" className="text-dc-muted" />
        <span className="font-semibold text-dc-header">{channel?.name}</span>
        <span className="text-dc-muted">/ {server.name}</span>
        {voiceLinkStatus === "connecting" ? (
          <span className="ml-2 text-[12px] text-dc-muted">Connecting…</span>
        ) : null}
        {voiceLinkStatus === "connected" ? (
          <span className="ml-2 text-[12px] text-dc-green">Live</span>
        ) : null}
      </header>
      {voiceError ? (
        <p className="px-4 py-2 text-[13px] text-dc-red">{voiceError}</p>
      ) : null}
      <div className="flex flex-1 flex-wrap content-center items-center justify-center gap-6 p-8">
        {participants.map((id) => {
          const u = getUser(id);
          return (
            <div key={id} className="flex flex-col items-center gap-2">
              <div
                className={`rounded-full p-1 ring-2 ${
                  voiceLinkStatus === "connected" ? "ring-dc-green" : "ring-dc-muted"
                }`}
              >
                <Avatar src={u.avatar} alt={u.name} size={80} status={u.status} />
              </div>
              <span className="text-[14px] font-semibold text-dc-header">{u.name}</span>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-center gap-3 border-t border-black/30 bg-[#2b2d31] py-4">
        <button
          type="button"
          onClick={() => setMuted(!muted)}
          className={`flex h-10 w-10 items-center justify-center rounded-full ${muted ? "bg-dc-red text-white" : "bg-[#1e1f22] text-dc-header"}`}
        >
          {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>
        <button
          type="button"
          onClick={() => setDeafened(!deafened)}
          className={`flex h-10 w-10 items-center justify-center rounded-full ${deafened ? "bg-dc-red text-white" : "bg-[#1e1f22] text-dc-header"}`}
        >
          {deafened ? <HeadphoneOff className="h-5 w-5" /> : <Headphones className="h-5 w-5" />}
        </button>
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1e1f22] text-dc-header"
          title="Video (coming soon)"
        >
          <Video className="h-5 w-5" />
        </button>
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1e1f22] text-dc-header"
          title="Screen share (coming soon)"
        >
          <ScreenShare className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => leaveVoice()}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-dc-red text-white"
        >
          <PhoneOff className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
