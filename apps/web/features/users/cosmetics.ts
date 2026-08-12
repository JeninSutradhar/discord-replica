/** Catalog of selectable profile cosmetics (IDs stored on profiles). */

export const NAMEPLATES = [
  { id: "none", label: "None", gradient: "transparent" },
  { id: "blurple", label: "Blurple", gradient: "linear-gradient(90deg,#5865f2,#7289da)" },
  { id: "candy", label: "Candy", gradient: "linear-gradient(90deg,#eb459e,#fee75c)" },
  { id: "aurora", label: "Aurora", gradient: "linear-gradient(90deg,#57f287,#00c6ff,#5865f2)" },
  { id: "ember", label: "Ember", gradient: "linear-gradient(90deg,#ed4245,#f0b232)" },
  { id: "midnight", label: "Midnight", gradient: "linear-gradient(90deg,#1e1f22,#5865f2)" },
] as const;

export const AVATAR_DECORATIONS = [
  { id: "none", label: "None", ring: "transparent" },
  { id: "gold", label: "Gold Ring", ring: "linear-gradient(135deg,#f0b232,#fee75c)" },
  { id: "neon", label: "Neon", ring: "linear-gradient(135deg,#57f287,#00c6ff)" },
  { id: "rose", label: "Rose", ring: "linear-gradient(135deg,#eb459e,#ed4245)" },
  { id: "ice", label: "Ice", ring: "linear-gradient(135deg,#00c6ff,#ffffff)" },
  { id: "void", label: "Void", ring: "linear-gradient(135deg,#23272a,#9b59b6)" },
] as const;

export const PROFILE_EFFECTS = [
  { id: "none", label: "None", css: "none" },
  { id: "sparkle", label: "Sparkle", css: "radial-gradient(circle at 20% 20%,rgba(255,255,255,.25),transparent 40%)" },
  { id: "haze", label: "Haze", css: "radial-gradient(circle at 80% 0%,rgba(88,101,242,.35),transparent 50%)" },
  { id: "glow", label: "Glow", css: "radial-gradient(circle at 50% 100%,rgba(235,69,158,.3),transparent 55%)" },
  { id: "scanlines", label: "Scanlines", css: "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,.08) 3px)" },
] as const;

export const PROFILE_FRAMES = [
  { id: "none", label: "None", border: "transparent" },
  { id: "soft", label: "Soft", border: "2px solid rgba(255,255,255,.15)" },
  { id: "blurple", label: "Blurple", border: "2px solid #5865f2" },
  { id: "gold", label: "Gold", border: "2px solid #f0b232" },
  { id: "green", label: "Green", border: "2px solid #57f287" },
] as const;

export const DISPLAY_NAME_FONTS = [
  { id: "default", label: "Default", style: { fontFamily: "var(--font-sans)", fontStyle: "normal", fontWeight: 800 } },
  { id: "ginto", label: "Ginto Italic", style: { fontFamily: "var(--font-display)", fontStyle: "italic", fontWeight: 800 } },
  { id: "mono", label: "Mono", style: { fontFamily: "ui-monospace, monospace", fontStyle: "normal", fontWeight: 700 } },
  { id: "wide", label: "Wide", style: { fontFamily: "var(--font-sans)", fontStyle: "normal", fontWeight: 900, letterSpacing: "0.08em" } },
] as const;

export const CONNECTION_PROVIDERS = [
  { id: "steam", label: "Steam", placeholder: "Steam profile URL or name" },
  { id: "xbox", label: "Xbox", placeholder: "Gamertag" },
  { id: "playstation", label: "PlayStation", placeholder: "PSN ID" },
  { id: "github", label: "GitHub", placeholder: "GitHub username" },
  { id: "spotify", label: "Spotify", placeholder: "Spotify profile" },
  { id: "riot", label: "Riot Games", placeholder: "Riot ID" },
  { id: "crunchyroll", label: "Crunchyroll", placeholder: "Username" },
  { id: "twitch", label: "Twitch", placeholder: "Twitch username" },
  { id: "youtube", label: "YouTube", placeholder: "Channel name" },
] as const;

export type NameplateId = (typeof NAMEPLATES)[number]["id"];
export type AvatarDecorationId = (typeof AVATAR_DECORATIONS)[number]["id"];
export type ProfileEffectId = (typeof PROFILE_EFFECTS)[number]["id"];
export type ProfileFrameId = (typeof PROFILE_FRAMES)[number]["id"];
export type DisplayNameFontId = (typeof DISPLAY_NAME_FONTS)[number]["id"];
