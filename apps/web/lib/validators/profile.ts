import { z } from "zod";

export const userStatusSchema = z.enum(["online", "idle", "dnd", "invisible"]);

export const patchProfileSchema = z
  .object({
    display_name: z.string().min(1).max(32).optional(),
    bio: z.string().max(190).nullable().optional(),
    pronouns: z.string().max(40).nullable().optional(),
    accent_color: z
      .string()
      .regex(/^#[0-9A-Fa-f]{6}$/, "Must be #RRGGBB")
      .nullable()
      .optional(),
    avatar_media_id: z.string().uuid().nullable().optional(),
    banner_media_id: z.string().uuid().nullable().optional(),
  })
  .strict();

const jsonObject = z.record(z.unknown());

export const putUserSettingsSchema = z
  .object({
    theme: z.enum(["dark", "light", "sync"]).optional(),
    theme_colors: jsonObject.optional(),
    message_display: z.enum(["cozy", "compact"]).optional(),
    ui_density: z.string().max(32).optional(),
    locale: z.string().min(2).max(16).optional(),
    timezone: z.string().max(64).nullable().optional(),
    accessibility: jsonObject.optional(),
    appearance: jsonObject.optional(),
    text_and_images: jsonObject.optional(),
    notifications: jsonObject.optional(),
    keybinds: jsonObject.optional(),
    privacy: jsonObject.optional(),
    voice_and_video: jsonObject.optional(),
    streamer_mode: jsonObject.optional(),
    advanced: jsonObject.optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "At least one setting required" });

export const patchStatusSchema = z
  .object({
    status: userStatusSchema.optional(),
    custom_status: z.string().max(128).nullable().optional(),
    custom_status_emoji: z.string().max(64).nullable().optional(),
    custom_status_expires_at: z.string().datetime().nullable().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "At least one field required" });

export type PatchProfileInput = z.infer<typeof patchProfileSchema>;
export type PutUserSettingsInput = z.infer<typeof putUserSettingsSchema>;
export type PatchStatusInput = z.infer<typeof patchStatusSchema>;
