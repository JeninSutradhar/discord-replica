import { z } from "zod";

export const createDmSchema = z.object({
  recipient_id: z.string().uuid(),
});

export const createGroupDmSchema = z.object({
  recipient_ids: z.array(z.string().uuid()).min(1).max(9),
});

export const patchGroupDmSchema = z
  .object({
    name: z.string().trim().min(1).max(100).nullable().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "At least one field required" });

export const createDmMessageSchema = z
  .object({
    content: z.string().max(4000).optional().default(""),
    reply_to_id: z.string().uuid().nullable().optional(),
  })
  .refine((v) => v.content.trim().length > 0, {
    message: "content is required",
  });

export const patchDmMessageSchema = z
  .object({
    content: z.string().trim().min(1).max(4000),
  })
  .strict();

export const markDmReadSchema = z.object({
  message_id: z.string().uuid(),
});

export const presenceHeartbeatSchema = z.object({
  status: z.enum(["online", "idle", "dnd", "invisible"]).optional(),
  activities: z.array(z.unknown()).optional().default([]),
  client_status: z.record(z.string(), z.string()).optional().default({}),
});
