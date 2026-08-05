import type { LocalTrack, RemoteTrack, Track } from "livekit-client";

export type VoiceVideoSource = "camera" | "screen";

type Entry = {
  track: Track;
  element: HTMLVideoElement;
};

const registry = new Map<string, Entry>();
const listeners = new Set<() => void>();

function key(identity: string, source: VoiceVideoSource) {
  return `${identity}:${source}`;
}

function notify() {
  for (const l of listeners) l();
}

export function subscribeVoiceTracks(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function listVoiceVideoKeys(): string[] {
  return [...registry.keys()];
}

export function hasVoiceVideo(identity: string, source: VoiceVideoSource) {
  return registry.has(key(identity, source));
}

export function attachVoiceVideo(
  identity: string,
  source: VoiceVideoSource,
  track: LocalTrack | RemoteTrack,
) {
  const k = key(identity, source);
  const existing = registry.get(k);
  if (existing?.track === track) return existing.element;

  if (existing) {
    existing.track.detach(existing.element);
    existing.element.remove();
    registry.delete(k);
  }

  const el = track.attach() as HTMLVideoElement;
  el.playsInline = true;
  el.autoplay = true;
  // Always mute video elements — audio rides on separate audio tracks.
  el.muted = true;
  el.dataset.lkVideo = k;
  el.className = "h-full w-full object-cover";
  registry.set(k, { track, element: el });
  notify();
  return el;
}

export function detachVoiceVideo(identity: string, source: VoiceVideoSource) {
  const k = key(identity, source);
  const existing = registry.get(k);
  if (!existing) return;
  existing.track.detach(existing.element);
  existing.element.remove();
  registry.delete(k);
  notify();
}

export function detachAllVoiceVideoFor(identity: string) {
  for (const source of ["camera", "screen"] as const) {
    detachVoiceVideo(identity, source);
  }
}

export function clearVoiceVideos() {
  for (const [k, entry] of registry) {
    entry.track.detach(entry.element);
    entry.element.remove();
    registry.delete(k);
  }
  notify();
}

export function mountVoiceVideo(
  container: HTMLElement,
  identity: string,
  source: VoiceVideoSource,
) {
  const entry = registry.get(key(identity, source));
  if (!entry) return false;
  if (entry.element.parentElement !== container) {
    container.replaceChildren(entry.element);
  }
  void entry.element.play().catch(() => undefined);
  return true;
}
