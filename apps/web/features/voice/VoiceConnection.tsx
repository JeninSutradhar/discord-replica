"use client";

import { useEffect, useRef } from "react";
import {
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  type LocalTrackPublication,
  type RemoteParticipant,
  type RemoteTrack,
  type RemoteTrackPublication,
  type Participant,
} from "livekit-client";
import { useDiscordApp } from "@/lib/discord-app-context";
import {
  attachVoiceVideo,
  clearVoiceVideos,
  detachAllVoiceVideoFor,
  detachVoiceVideo,
} from "@/features/voice/voiceTrackRegistry";

function sourceFromPublication(
  pub: RemoteTrackPublication | LocalTrackPublication,
): "camera" | "screen" | null {
  if (pub.source === Track.Source.Camera) return "camera";
  if (pub.source === Track.Source.ScreenShare) return "screen";
  return null;
}

/**
 * Persistent LiveKit session — audio + camera + screen share.
 */
export function VoiceConnection() {
  const {
    voiceChannel,
    muted,
    deafened,
    cameraEnabled,
    screenSharing,
    setCameraEnabled,
    setScreenSharing,
    setVoiceLinkStatus,
    setVoiceError,
    setVoiceRemoteIds,
    setSpeakingIds,
    me,
  } = useDiscordApp();

  const roomRef = useRef<Room | null>(null);
  const localId = me?.id ? `local:${me.id}` : "local:me";

  useEffect(() => {
    if (!voiceChannel) {
      setVoiceLinkStatus("idle");
      setVoiceError(null);
      setVoiceRemoteIds([]);
      setSpeakingIds([]);
      setCameraEnabled(false);
      setScreenSharing(false);
      clearVoiceVideos();
      return;
    }

    let cancelled = false;
    let active: Room | null = null;
    const { serverId, channelId } = voiceChannel;

    void (async () => {
      setVoiceLinkStatus("connecting");
      setVoiceError(null);
      setVoiceRemoteIds([]);
      setSpeakingIds([]);
      clearVoiceVideos();

      const sessionId = crypto.randomUUID();
      const stateRes = await fetch(`/api/v1/servers/${serverId}/voice-state/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel_id: channelId,
          session_id: sessionId,
          self_mute: muted,
          self_deaf: deafened,
          self_video: false,
          self_stream: false,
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

      const r = new Room({
        adaptiveStream: true,
        dynacast: true,
      });
      active = r;
      roomRef.current = r;

      const addRemote = (identity: string) => {
        setVoiceRemoteIds((prev) => (prev.includes(identity) ? prev : [...prev, identity]));
      };
      const removeRemote = (identity: string) => {
        setVoiceRemoteIds((prev) => prev.filter((id) => id !== identity));
        detachAllVoiceVideoFor(identity);
      };

      const onTrackSubscribed = (
        track: RemoteTrack,
        pub: RemoteTrackPublication,
        participant: RemoteParticipant,
      ) => {
        if (track.kind === Track.Kind.Audio) {
          const el = track.attach();
          el.dataset.lk = participant.identity;
          document.body.appendChild(el);
        }
        const src = sourceFromPublication(pub);
        if (track.kind === Track.Kind.Video && src) {
          attachVoiceVideo(participant.identity, src, track);
        }
        addRemote(participant.identity);
      };

      const onTrackUnsubscribed = (
        track: RemoteTrack,
        pub: RemoteTrackPublication,
        participant: RemoteParticipant,
      ) => {
        if (track.kind === Track.Kind.Audio) {
          document
            .querySelectorAll(`audio[data-lk="${participant.identity}"]`)
            .forEach((el) => el.remove());
        }
        const src = sourceFromPublication(pub);
        if (src) detachVoiceVideo(participant.identity, src);
      };

      const onLocalTrackPublished = (pub: LocalTrackPublication) => {
        const track = pub.track;
        if (!track || track.kind !== Track.Kind.Video) return;
        const src = sourceFromPublication(pub);
        if (src) attachVoiceVideo(localId, src, track);
      };

      const onLocalTrackUnpublished = (pub: LocalTrackPublication) => {
        const src = sourceFromPublication(pub);
        if (src) detachVoiceVideo(localId, src);
      };

      const syncSpeaking = () => {
        const ids: string[] = [];
        if (r.localParticipant.isSpeaking && me?.id) ids.push(me.id);
        for (const p of r.remoteParticipants.values()) {
          if (p.isSpeaking) ids.push(p.identity);
        }
        setSpeakingIds(ids);
      };

      r.on(RoomEvent.TrackSubscribed, onTrackSubscribed);
      r.on(RoomEvent.TrackUnsubscribed, onTrackUnsubscribed);
      r.on(RoomEvent.LocalTrackPublished, onLocalTrackPublished);
      r.on(RoomEvent.LocalTrackUnpublished, onLocalTrackUnpublished);
      r.on(RoomEvent.ParticipantConnected, (p) => addRemote(p.identity));
      r.on(RoomEvent.ParticipantDisconnected, (p) => {
        document.querySelectorAll(`audio[data-lk="${p.identity}"]`).forEach((el) => el.remove());
        removeRemote(p.identity);
      });
      r.on(RoomEvent.ActiveSpeakersChanged, (speakers: Participant[]) => {
        setSpeakingIds(speakers.map((s) => (s === r.localParticipant ? (me?.id ?? localId) : s.identity)));
      });
      r.on(RoomEvent.ParticipantAttributesChanged, syncSpeaking);

      try {
        await r.connect(tokJson.data.url, tokJson.data.token);
        for (const p of r.remoteParticipants.values()) {
          addRemote(p.identity);
          for (const pub of p.trackPublications.values()) {
            if (pub.isSubscribed && pub.track) {
              onTrackSubscribed(pub.track as RemoteTrack, pub, p);
            }
          }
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
      clearVoiceVideos();
      void active?.disconnect();
      roomRef.current = null;
      void fetch(`/api/v1/servers/${serverId}/voice-state/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel_id: null }),
      });
      setVoiceLinkStatus("idle");
      setVoiceRemoteIds([]);
      setSpeakingIds([]);
      setCameraEnabled(false);
      setScreenSharing(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceChannel?.serverId, voiceChannel?.channelId, me?.id]);

  // Mic / deafen
  useEffect(() => {
    const room = roomRef.current;
    if (!room || room.state !== ConnectionState.Connected) return;
    void room.localParticipant.setMicrophoneEnabled(!muted && !deafened);
    if (voiceChannel) {
      void fetch(`/api/v1/servers/${voiceChannel.serverId}/voice-state/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel_id: voiceChannel.channelId,
          self_mute: muted,
          self_deaf: deafened,
          self_video: cameraEnabled,
          self_stream: screenSharing,
        }),
      });
    }
  }, [muted, deafened, cameraEnabled, screenSharing, voiceChannel]);

  // Camera
  useEffect(() => {
    const room = roomRef.current;
    if (!room || room.state !== ConnectionState.Connected) return;
    void (async () => {
      try {
        await room.localParticipant.setCameraEnabled(cameraEnabled);
        if (!cameraEnabled) detachVoiceVideo(localId, "camera");
      } catch (e) {
        setCameraEnabled(false);
        setVoiceError(e instanceof Error ? e.message : "Could not enable camera");
      }
    })();
  }, [cameraEnabled, localId, setCameraEnabled, setVoiceError]);

  // Screen share
  useEffect(() => {
    const room = roomRef.current;
    if (!room || room.state !== ConnectionState.Connected) return;
    void (async () => {
      try {
        await room.localParticipant.setScreenShareEnabled(screenSharing, {
          audio: true,
        });
        if (!screenSharing) detachVoiceVideo(localId, "screen");
      } catch (e) {
        setScreenSharing(false);
        // User cancelled picker is common — don't surface as hard error unless unexpected
        const msg = e instanceof Error ? e.message : "Screen share failed";
        if (!/permission|cancel|denied|NotAllowed/i.test(msg)) {
          setVoiceError(msg);
        }
      }
    })();
  }, [screenSharing, localId, setScreenSharing, setVoiceError]);

  return null;
}
