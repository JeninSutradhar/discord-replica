"use client";

import { useEffect, useRef } from "react";
import {
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  type RemoteParticipant,
  type RemoteTrack,
  type RemoteTrackPublication,
} from "livekit-client";
import { useDiscordApp } from "@/lib/discord-app-context";

/**
 * Persistent LiveKit session — stays mounted while `voiceChannel` is set,
 * even when browsing other channels (Discord-like).
 */
export function VoiceConnection() {
  const {
    voiceChannel,
    muted,
    deafened,
    setVoiceLinkStatus,
    setVoiceError,
    setVoiceRemoteIds,
  } = useDiscordApp();

  const roomRef = useRef<Room | null>(null);

  useEffect(() => {
    if (!voiceChannel) {
      setVoiceLinkStatus("idle");
      setVoiceError(null);
      setVoiceRemoteIds([]);
      return;
    }

    let cancelled = false;
    let active: Room | null = null;
    const { serverId, channelId } = voiceChannel;

    void (async () => {
      setVoiceLinkStatus("connecting");
      setVoiceError(null);
      setVoiceRemoteIds([]);

      const sessionId = crypto.randomUUID();
      const stateRes = await fetch(`/api/v1/servers/${serverId}/voice-state/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel_id: channelId,
          session_id: sessionId,
          self_mute: muted,
          self_deaf: deafened,
        }),
      });
      if (!stateRes.ok && !cancelled) {
        const j = await stateRes.json().catch(() => ({}));
        setVoiceLinkStatus("error");
        setVoiceError(j.error?.message ?? "Failed to update voice state");
        return;
      }

      const tokRes = await fetch("/api/v1/voice/livekit-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ server_id: serverId, channel_id: channelId }),
      });
      const tokJson = await tokRes.json().catch(() => ({}));
      if (!tokRes.ok) {
        if (!cancelled) {
          setVoiceLinkStatus("error");
          setVoiceError(
            tokJson.error?.message ??
              "LiveKit is not configured. Set LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET.",
          );
        }
        return;
      }

      const r = new Room();
      active = r;
      roomRef.current = r;

      const addRemote = (identity: string) => {
        setVoiceRemoteIds((prev) => (prev.includes(identity) ? prev : [...prev, identity]));
      };
      const removeRemote = (identity: string) => {
        setVoiceRemoteIds((prev) => prev.filter((id) => id !== identity));
      };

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
        addRemote(participant.identity);
      };

      r.on(RoomEvent.TrackSubscribed, onTrack);
      r.on(RoomEvent.ParticipantConnected, (p) => addRemote(p.identity));
      r.on(RoomEvent.ParticipantDisconnected, (p) => {
        document.querySelectorAll(`audio[data-lk="${p.identity}"]`).forEach((el) => el.remove());
        removeRemote(p.identity);
      });

      try {
        await r.connect(tokJson.data.url, tokJson.data.token);
        // Seed remotes already in the room
        for (const p of r.remoteParticipants.values()) {
          addRemote(p.identity);
        }
        await r.localParticipant.setMicrophoneEnabled(!muted && !deafened);
        if (!cancelled) setVoiceLinkStatus("connected");
      } catch (e) {
        if (!cancelled) {
          setVoiceLinkStatus("error");
          setVoiceError(e instanceof Error ? e.message : "Failed to connect to LiveKit");
        }
        void r.disconnect();
        roomRef.current = null;
      }
    })();

    return () => {
      cancelled = true;
      document.querySelectorAll("audio[data-lk]").forEach((el) => el.remove());
      void active?.disconnect();
      roomRef.current = null;
      void fetch(`/api/v1/servers/${serverId}/voice-state/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel_id: null }),
      });
      setVoiceLinkStatus("idle");
      setVoiceRemoteIds([]);
    };
    // muted/deafened applied in separate effect so reconnect isn't triggered
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceChannel?.serverId, voiceChannel?.channelId]);

  useEffect(() => {
    const room = roomRef.current;
    if (!room || room.state !== ConnectionState.Connected) return;
    void room.localParticipant.setMicrophoneEnabled(!muted && !deafened);
    // Push mute flags to DB for sidebar indicators
    if (voiceChannel) {
      void fetch(`/api/v1/servers/${voiceChannel.serverId}/voice-state/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel_id: voiceChannel.channelId,
          self_mute: muted,
          self_deaf: deafened,
        }),
      });
    }
  }, [muted, deafened, voiceChannel]);

  return null;
}
