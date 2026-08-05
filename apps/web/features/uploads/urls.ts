import { getSupabaseUrl } from "@/lib/supabase/env";
import { PUBLIC_BUCKETS } from "@/features/uploads/config";

/** Build a public Storage object URL for public buckets. */
export function publicObjectUrl(bucket: string, path: string | null | undefined): string | null {
  if (!path) return null;
  if (!PUBLIC_BUCKETS.has(bucket)) return null;
  const base = getSupabaseUrl();
  if (!base) return null;
  const encoded = path
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${encoded}`;
}

export function avatarPublicUrl(avatarPath: string | null | undefined): string | null {
  return publicObjectUrl("avatars", avatarPath);
}

export function bannerPublicUrl(bannerPath: string | null | undefined): string | null {
  return publicObjectUrl("banners", bannerPath);
}

export function serverIconPublicUrl(iconPath: string | null | undefined): string | null {
  return publicObjectUrl("server-icons", iconPath);
}
