"use client";

import { useEffect, useRef, useState } from "react";
import type { Server } from "@/lib/discord-data";
import { getUser } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import { Avatar, ChannelIcon } from "../primitives";
import { MicOff, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  hasVoiceVideo,
  mountVoiceVideo,
  subscribeVoiceTracks,
  type VoiceVideoSource,
} from "@/features/voice/voiceTrackRegistry";

const TILE_COLORS = [
  "#1e1f22",
  "#2b2d31",
  "#5865f2",
  "#eb459e",
  "#57f287",
  "#fee75c",
  "#ed4245",
  "#3ba55d",
  "#4e5058",
  "#232428",
];

function tileColor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return TILE_COLORS[Math.abs(hash) % TILE_COLORS.length];
}

function VideoMount({
  identity,
  source,
  className,
}: {
  identity: string;
  source: VoiceVideoSource;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [, bump] = useState(0);

  useEffect(() => subscribeVoiceTracks(() => bump((n) => n + 1)), []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!mountVoiceVideo(el, identity, source)) {
      el.replaceChildren();
    }
  });

  if (!hasVoiceVideo(identity, source)) return null;
  return <div ref={ref} className={cn("absolute inset-0", className)} />;
}

export function VoiceStage({ server, channelId }: { server: Server; channelId: string }) {
  const {
    joinVoice,
    voiceChannel,
    voiceLinkStatus,
    voiceError,
    voiceRemoteIds,
    muted,
    cameraEnabled,
    screenSharing,
    speakingIds,
    me,
  } = useDiscordApp();
  const [, bump] = useState(0);
  useEffect(() => subscribeVoiceTracks(() => bump((n) => n + 1)), []);

  const channel = server.groups.flatMap((g) => g.channels).find((c) => c.id === channelId);
  const connected =
    voiceChannel?.serverId === server.id && voiceChannel.channelId === channelId;

  const selfId = me?.id ?? "me";
  const localVideoId = me?.id ? `local:${me.id}` : "local:me";
  const participants = connected
    ? [selfId, ...voiceRemoteIds.filter((id) => id !== me?.id)]
    : [];

  if (!connected) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-[#313338]">
        <ChannelIcon kind="voice" className="h-16 w-16 text-dc-muted" />
        <h2 className="text-[24px] font-bold text-dc-header">{channel?.name ?? "Voice"}</h2>
        <p className="max-w-sm text-center text-[14px] text-dc-muted">
          No one is currently in this voice channel. Join to start talking.
        </p>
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

  const screenSharers = participants.filter((id) => {
    const vid = id === selfId ? localVideoId : id;
    return hasVoiceVideo(vid, "screen") || (id === selfId && screenSharing);
  });

  const count = participants.length;
  const gridClass =
    count <= 1
      ? "grid-cols-1 max-w-[520px]"
      : count === 2
        ? "grid-cols-1 sm:grid-cols-2 max-w-[900px]"
        : count <= 4
          ? "grid-cols-2 max-w-[960px]"
          : "grid-cols-2 lg:grid-cols-3 max-w-[1100px]";

  return (
    <div className="flex flex-1 flex-col bg-black">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-white/5 bg-[#1e1f22] px-4">
        <ChannelIcon kind="voice" className="text-dc-muted" />
        <span className="text-[16px] font-semibold text-dc-header">{channel?.name}</span>
        <div className="mx-2 h-4 w-px bg-white/10" />
        <span className="truncate text-[14px] text-dc-muted">{server.name}</span>
        {voiceLinkStatus === "connecting" ? (
          <span className="ml-auto text-[12px] text-dc-muted">Connecting…</span>
        ) : null}
        {voiceLinkStatus === "connected" ? (
          <span className="ml-auto text-[12px] font-medium text-dc-green">Connected</span>
        ) : null}
        {voiceLinkStatus === "error" ? (
          <span className="ml-auto text-[12px] font-medium text-dc-red">Error</span>
        ) : null}
      </header>
      {voiceError ? (
        <p className="bg-[#2b2d31] px-4 py-2 text-[13px] text-dc-red">{voiceError}</p>
      ) : null}

      {screenSharers.length > 0 ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2 p-3 md:flex-row">
          <div className="relative min-h-[240px] flex-1 overflow-hidden rounded-[8px] bg-[#1e1f22]">
            {screenSharers.map((id) => {
              const vid = id === selfId ? localVideoId : id;
              const u = getUser(id);
              return (
                <div key={`screen-${id}`} className="absolute inset-0">
                  <VideoMount identity={vid} source="screen" />
                  <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded bg-black/60 px-2 py-1 text-[12px] font-semibold text-white">
                    <Monitor className="h-3.5 w-3.5" />
                    {u.name}
                    {id === selfId ? " (You)" : ""}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex max-h-[40%] gap-2 overflow-x-auto md:max-h-none md:w-[220px] md:flex-col md:overflow-y-auto">
            {participants.map((id) => (
              <ParticipantTile
                key={id}
                id={id}
                selfId={selfId}
                localVideoId={localVideoId}
                muted={muted}
                cameraEnabled={cameraEnabled}
                speakingIds={speakingIds}
                compact
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center overflow-auto p-4 md:p-6">
          <div className={cn("grid w-full gap-2 md:gap-3", gridClass)}>
            {participants.map((id) => (
              <ParticipantTile
                key={id}
                id={id}
                selfId={selfId}
                localVideoId={localVideoId}
                muted={muted}
                cameraEnabled={cameraEnabled}
                speakingIds={speakingIds}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ParticipantTile({
  id,
  selfId,
  localVideoId,
  muted,
  cameraEnabled,
  speakingIds,
  compact,
}: {
  id: string;
  selfId: string;
  localVideoId: string;
  muted: boolean;
  cameraEnabled: boolean;
  speakingIds: string[];
  compact?: boolean;
}) {
  const u = getUser(id);
  const isSelf = id === selfId;
  const isMuted = isSelf && muted;
  const speaking = speakingIds.includes(id);
  const videoId = isSelf ? localVideoId : id;
  const showCamera = hasVoiceVideo(videoId, "camera") || (isSelf && cameraEnabled);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[8px] transition-[box-shadow]",
        compact ? "h-[120px] w-[160px] shrink-0 md:h-[100px] md:w-full" : "aspect-[16/10] min-h-[140px]",
        speaking ? "shadow-[0_0_0_2px_#23a559]" : "shadow-[0_0_0_1px_rgba(255,255,255,0.06)]",
      )}
      style={{ backgroundColor: u.color ?? tileColor(id) }}
    >
      {showCamera ? (
        <VideoMount identity={videoId} source="camera" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className={cn(
              "rounded-full",
              speaking ? "ring-2 ring-[#23a559] ring-offset-2 ring-offset-transparent" : "",
            )}
          >
            <Avatar src={u.avatar} alt={u.name} size={compact ? 48 : 80} />
          </div>
        </div>
      )}
      <div className="absolute right-0 bottom-0 left-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent p-2 pt-8">
        <div className="flex min-w-0 items-center gap-1.5">
          {isMuted ? (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ed4245]">
              <MicOff className="h-3 w-3 text-white" strokeWidth={2.5} />
            </span>
          ) : null}
          <span className="truncate text-[14px] font-semibold text-white drop-shadow">
            {u.name}
            {isSelf ? " (You)" : ""}
          </span>
        </div>
      </div>
    </div>
  );
}
