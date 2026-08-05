import type { UploadPurpose } from "@/lib/validators/uploads";

export const PURPOSE_BUCKET: Record<UploadPurpose, string> = {
  avatar: "avatars",
  banner: "banners",
  server_icon: "server-icons",
  attachment: "attachments",
  emoji: "attachments",
  sticker: "attachments",
  sound: "attachments",
  event_cover: "attachments",
  widget: "attachments",
};

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export const PURPOSE_MIME: Record<UploadPurpose, readonly string[]> = {
  avatar: IMAGE_TYPES,
  banner: IMAGE_TYPES,
  server_icon: IMAGE_TYPES,
  attachment: [...IMAGE_TYPES, "image/avif"],
  emoji: IMAGE_TYPES,
  sticker: IMAGE_TYPES,
  sound: ["audio/mpeg", "audio/ogg", "audio/wav"],
  event_cover: IMAGE_TYPES,
  widget: IMAGE_TYPES,
};

export const PURPOSE_MAX_BYTES: Record<UploadPurpose, number> = {
  avatar: 5 * 1024 * 1024,
  banner: 10 * 1024 * 1024,
  server_icon: 5 * 1024 * 1024,
  attachment: 25 * 1024 * 1024,
  emoji: 256 * 1024,
  sticker: 512 * 1024,
  sound: 512 * 1024,
  event_cover: 10 * 1024 * 1024,
  widget: 5 * 1024 * 1024,
};

export const PUBLIC_BUCKETS = new Set(["avatars", "banners", "server-icons"]);

export function sanitizeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "file";
  return base.replace(/[^\w.\-()+ ]+/g, "_").slice(0, 180) || "file";
}

export function buildStoragePath(opts: {
  purpose: UploadPurpose;
  userId: string;
  filename: string;
  channelId?: string | null;
}): string {
  const safe = sanitizeFilename(opts.filename);
  const id = crypto.randomUUID();
  if (opts.purpose === "attachment") {
    if (!opts.channelId) throw new Error("channel_id required for attachments");
    return `${opts.channelId}/${opts.userId}/${id}-${safe}`;
  }
  // avatar, banner, server_icon: {userId}/...
  return `${opts.userId}/${id}-${safe}`;
}
