import { z } from "zod";

export const uploadPurposeSchema = z.enum([
  "avatar",
  "banner",
  "server_icon",
  "attachment",
  "emoji",
  "sticker",
  "sound",
  "event_cover",
  "widget",
]);

export const signUploadSchema = z
  .object({
    purpose: uploadPurposeSchema,
    filename: z.string().trim().min(1).max(255),
    content_type: z.string().trim().min(3).max(128),
    size_bytes: z.number().int().positive(),
    server_id: z.string().uuid().nullable().optional(),
    channel_id: z.string().uuid().nullable().optional(),
  })
  .strict();

export const signedDownloadSchema = z
  .object({
    expires_in: z.number().int().min(1).max(3600).optional().default(60),
  })
  .strict();

export type SignUploadInput = z.infer<typeof signUploadSchema>;
export type UploadPurpose = z.infer<typeof uploadPurposeSchema>;
