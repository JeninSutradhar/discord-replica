import { avatarPublicUrl, bannerPublicUrl } from "@/features/uploads/urls";
import type { ProfileRow, UserSettingsRow } from "@/types/database";

export type ProfileDto = {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  banner_url: string | null;
  bio: string | null;
  pronouns: string | null;
  phone: string | null;
  accent_color: string | null;
  banner_color: string | null;
  nameplate: string | null;
  avatar_decoration: string | null;
  profile_effect: string | null;
  profile_frame: string | null;
  display_name_font: string | null;
  status: ProfileRow["status"];
  custom_status: string | null;
  custom_status_emoji: string | null;
  custom_status_expires_at: string | null;
  premium_type: number;
  created_at: string;
};

export type UserSettingsDto = {
  theme: string;
  theme_colors: unknown;
  message_display: string;
  ui_density: string;
  locale: string;
  timezone: string | null;
  accessibility: unknown;
  appearance: unknown;
  text_and_images: unknown;
  notifications: unknown;
  keybinds: unknown;
  privacy: unknown;
  voice_and_video: unknown;
  streamer_mode: unknown;
  advanced: unknown;
  updated_at: string;
};

export type ProfileConnectionDto = {
  id: string;
  provider: string;
  username: string;
  url: string | null;
  verified: boolean;
  visibility: string;
  position: number;
};

export function toProfileDto(row: ProfileRow): ProfileDto {
  return {
    id: row.id,
    username: row.username,
    display_name: row.display_name,
    avatar_url: avatarPublicUrl(row.avatar_path),
    banner_url: bannerPublicUrl(row.banner_path),
    bio: row.bio,
    pronouns: row.pronouns,
    phone: row.phone ?? null,
    accent_color: row.accent_color,
    banner_color: row.banner_color ?? null,
    nameplate: row.nameplate ?? null,
    avatar_decoration: row.avatar_decoration ?? null,
    profile_effect: row.profile_effect ?? null,
    profile_frame: row.profile_frame ?? null,
    display_name_font: row.display_name_font ?? null,
    status: row.status,
    custom_status: row.custom_status,
    custom_status_emoji: row.custom_status_emoji,
    custom_status_expires_at: row.custom_status_expires_at,
    premium_type: row.premium_type,
    created_at: row.created_at,
  };
}

export function toUserSettingsDto(row: UserSettingsRow): UserSettingsDto {
  return {
    theme: row.theme,
    theme_colors: row.theme_colors,
    message_display: row.message_display,
    ui_density: row.ui_density,
    locale: row.locale,
    timezone: row.timezone,
    accessibility: row.accessibility,
    appearance: row.appearance,
    text_and_images: row.text_and_images,
    notifications: row.notifications,
    keybinds: row.keybinds,
    privacy: row.privacy,
    voice_and_video: row.voice_and_video,
    streamer_mode: row.streamer_mode,
    advanced: row.advanced,
    updated_at: row.updated_at,
  };
}
