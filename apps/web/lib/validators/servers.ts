import { z } from "zod";

export const createServerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  icon_media_id: z.string().uuid().nullable().optional(),
});

export const patchServerSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().max(1000).nullable().optional(),
    verification_level: z.number().int().min(0).max(4).optional(),
    preferred_locale: z.string().min(2).max(16).optional(),
    system_channel_id: z.string().uuid().nullable().optional(),
    afk_channel_id: z.string().uuid().nullable().optional(),
    afk_timeout: z.number().int().min(60).max(3600).optional(),
    is_discoverable: z.boolean().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "At least one field required" });

export const createChannelSchema = z.object({
  name: z.string().trim().min(1).max(100),
  type: z.enum([
    "guild_text",
    "guild_voice",
    "guild_category",
    "guild_announcement",
    "guild_stage",
    "guild_forum",
  ]),
  parent_id: z.string().uuid().nullable().optional(),
  topic: z.string().max(1024).nullable().optional(),
  nsfw: z.boolean().optional(),
  bitrate: z.number().int().optional(),
  user_limit: z.number().int().optional(),
  rate_limit_per_user: z.number().int().min(0).max(21600).optional(),
  position: z.number().int().optional(),
});

export const patchChannelSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    topic: z.string().max(1024).nullable().optional(),
    parent_id: z.string().uuid().nullable().optional(),
    nsfw: z.boolean().optional(),
    position: z.number().int().optional(),
    rate_limit_per_user: z.number().int().min(0).max(21600).optional(),
    bitrate: z.number().int().optional(),
    user_limit: z.number().int().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "At least one field required" });

export const channelPositionsSchema = z.object({
  positions: z
    .array(
      z.object({
        id: z.string().uuid(),
        position: z.number().int(),
        parent_id: z.string().uuid().nullable().optional(),
      }),
    )
    .min(1),
});

export const createInviteSchema = z.object({
  max_age: z.number().int().min(0).max(604800).optional().default(86400),
  max_uses: z.number().int().min(0).max(100).optional().default(0),
  temporary: z.boolean().optional().default(false),
  unique: z.boolean().optional().default(true),
});

export type CreateServerInput = z.infer<typeof createServerSchema>;
export type CreateChannelInput = z.infer<typeof createChannelSchema>;
export type CreateInviteInput = z.infer<typeof createInviteSchema>;
