import { avatarPublicUrl } from "@/features/uploads/urls";

/** Dicebear fallback used when no uploaded avatar is available. */
export function dicebearAvatarUrl(seed: string): string {
  return `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(seed)}&radius=50`;
}

/**
 * Resolve an avatar for display.
 * - Full http(s) URLs are returned as-is
 * - Storage paths are converted via avatarPublicUrl
 * - Missing values fall back to Dicebear seeded by `seed`
 */
export function resolveAvatarUrl(
  avatarPathOrUrl: string | null | undefined,
  seed: string,
): string {
  if (avatarPathOrUrl) {
    if (
      avatarPathOrUrl.startsWith("http://") ||
      avatarPathOrUrl.startsWith("https://") ||
      avatarPathOrUrl.startsWith("data:") ||
      avatarPathOrUrl.startsWith("blob:")
    ) {
      return avatarPathOrUrl;
    }
    const pub = avatarPublicUrl(avatarPathOrUrl);
    if (pub) return pub;
  }
  return dicebearAvatarUrl(seed || "user");
}
