/** Deterministic visual defaults for servers without custom icon/banner. */

const BANNER_GRADIENTS = [
  "linear-gradient(135deg, #5865f2 0%, #eb459e 50%, #fee75c 100%)",
  "linear-gradient(135deg, #57f287 0%, #5865f2 55%, #9b59b6 100%)",
  "linear-gradient(135deg, #ed4245 0%, #f0b232 50%, #fee75c 100%)",
  "linear-gradient(135deg, #1abc9c 0%, #3498db 50%, #9b59b6 100%)",
  "linear-gradient(120deg, #23272a 0%, #5865f2 45%, #eb459e 100%)",
  "linear-gradient(160deg, #11998e 0%, #38ef7d 100%)",
  "linear-gradient(135deg, #fc5c7d 0%, #6a82fb 100%)",
  "linear-gradient(135deg, #c471f5 0%, #fa71cd 100%)",
  "linear-gradient(135deg, #4e54c8 0%, #8f94fb 100%)",
  "linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)",
  "linear-gradient(135deg, #ff6a00 0%, #ee0979 100%)",
  "linear-gradient(135deg, #00c6ff 0%, #0072ff 100%)",
] as const;

const ICON_GRADIENTS = [
  "linear-gradient(135deg, #5865f2, #7289da)",
  "linear-gradient(135deg, #eb459e, #5865f2)",
  "linear-gradient(135deg, #57f287, #3ba55d)",
  "linear-gradient(135deg, #fee75c, #f0b232)",
  "linear-gradient(135deg, #ed4245, #c03537)",
  "linear-gradient(135deg, #00c6ff, #0072ff)",
  "linear-gradient(135deg, #fc5c7d, #6a82fb)",
  "linear-gradient(135deg, #11998e, #38ef7d)",
] as const;

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function serverBannerGradient(seed: string): string {
  const i = hashSeed(seed || "server") % BANNER_GRADIENTS.length;
  return BANNER_GRADIENTS[i]!;
}

export function serverIconGradient(seed: string): string {
  const i = hashSeed(`icon:${seed || "server"}`) % ICON_GRADIENTS.length;
  return ICON_GRADIENTS[i]!;
}

/** Two-letter initials like Discord server rail (e.g. "Neon Arcade" → "NA"). */
export function serverInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0]![0]! + parts[1]![0]!).toUpperCase();
  }
  const compact = name.replace(/[^a-zA-Z0-9]/g, "");
  if (compact.length >= 2) return compact.slice(0, 2).toUpperCase();
  return (name.trim().slice(0, 1) || "?").toUpperCase();
}

/** Dicebear shapes avatar — richer than a letter tile when no uploaded icon. */
export function serverDefaultIconUrl(seed: string): string {
  return `https://api.dicebear.com/9.x/shapes/svg?seed=${encodeURIComponent(seed || "server")}&radius=20`;
}
