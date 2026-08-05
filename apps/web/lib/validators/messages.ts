import { z } from "zod";

export const createMessageSchema = z
  .object({
    content: z.string().max(4000).optional().default(""),
    tts: z.boolean().optional().default(false),
    reply_to_id: z.string().uuid().nullable().optional(),
    nonce: z.string().max(64).optional(),
    attachment_media_ids: z.array(z.string().uuid()).max(10).optional().default([]),
  })
  .refine((v) => v.content.trim().length > 0 || v.attachment_media_ids.length > 0, {
    message: "content or attachment_media_ids is required",
  });

export const patchMessageSchema = z
  .object({
    content: z.string().trim().min(1).max(4000),
  })
  .strict();

export const markReadSchema = z.object({
  message_id: z.string().uuid(),
});

export const reactionBodySchema = z
  .object({
    burst: z.boolean().optional().default(false),
  })
  .strict();

export type CreateMessageInput = z.infer<typeof createMessageSchema>;
