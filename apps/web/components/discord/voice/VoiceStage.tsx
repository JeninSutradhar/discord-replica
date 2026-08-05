"use client";

import { useEffect, useState } from "react";
import {
  Room,
  RoomEvent,
  Track,
  type RemoteTrack,
  type RemoteTrackPublication,
  type RemoteParticipant,
} from "livekit-client";
import type { Server } from "@/lib/discord-data";
import { getUser } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import { Avatar, ChannelIcon } from "../primitives";
import { PhoneOff, ScreenShare, Video, Mic, MicOff, Headphones, HeadphoneOff } from "lucide-react";

export function VoiceStage({ server, channelId }: { server: Server; channelId: string }) {
  const { leaveVoice, muted, deafened, setMuted, setDeafened, joinVoice, voiceChannel, me } =
    useDiscordApp();
  const channel = server.groups.flatMap((g) => g.channels).find((c) => c.id === channelId);
  const connected = voiceChannel?.serverId === server.id && voiceChannel.channelId === channelId;
  const [error, setError] = useState<string | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [remoteIds, setRemoteIds] = useState<string[]>([]);

  useEffect(() => {
    if (!connected) return;
    let cancelled = false;
    let active: Room | null = null;

    void (async () => {
      setError(null);
      const sessionId = crypto.randomUUID();
      await fetch(`/api/v1/servers/${server.id}/voice-state/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel_id: channelId,
          session_id: sessionId,
          self_mute: muted,
          self_deaf: deafened,
        }),
      });

      const tokRes = await fetch("/api/v1/voice/livekit-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ server_id: server.id, channel_id: channelId }),
      });
      const tokJson = await tokRes.json().catch(() => ({}));
      if (!tokRes.ok) {
        if (!cancelled) {
          setError(
            tokJson.error?.message ??
              "LiveKit is not configured. Set LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET.",
          );
        }
        return;
      }

      const r = new Room();
      active = r;
      const onTrack = (
        track: RemoteTrack,
        _pub: RemoteTrackPublication,
        participant: RemoteParticipant,
      ) => {
        if (track.kind === Track.Kind.Audio) {
          const el = track.attach();
          el.dataset.lk = participant.identity;
          document.body.appendChild(el);
        }
        setRemoteIds((prev) =>
          prev.includes(participant.identity) ? prev : [...prev, participant.identity],
        );
      };
      r.on(RoomEvent.TrackSubscribed, onTrack);
      r.on(RoomEvent.ParticipantDisconnected, (p) => {
        setRemoteIds((prev) => prev.filter((id) => id !== p.identity));
      });

      try {
        await r.connect(tokJson.data.url, tokJson.data.token);
        await r.localParticipant.setMicrophoneEnabled(!muted);
        if (!cancelled) setRoom(r);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to connect to LiveKit");
      }
    })();

    return () => {
      cancelled = true;
      document.querySelectorAll("audio[data-lk]").forEach((el) => el.remove());
      void active?.disconnect();
      void fetch(`/api/v1/servers/${server.id}/voice-state/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel_id: null }),
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- join once per connection
  }, [connected, server.id, channelId]);

  useEffect(() => {
    if (!room) return;
    void room.localParticipant.setMicrophoneEnabled(!muted && !deafened);
  }, [room, muted, deafened]);

  const participants = [
    me?.id ?? "me",
    ...remoteIds.filter((id) => id !== me?.id),
  ];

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
      </header>
      {error ? (
        <p className="px-4 py-2 text-[13px] text-dc-red">{error}</p>
      ) : null}
      <div className="flex flex-1 flex-wrap content-center items-center justify-center gap-6 p-8">
        {participants.map((id) => {
          const u = getUser(id);
          return (
            <div key={id} className="flex flex-col items-center gap-2">
              <div className="rounded-full p-1 ring-2 ring-dc-green">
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
        <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1e1f22] text-dc-header">
          <Video className="h-5 w-5" />
        </button>
        <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1e1f22] text-dc-header">
          <ScreenShare className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => {
            void room?.disconnect();
            leaveVoice();
          }}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-dc-red text-white"
        >
          <PhoneOff className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
