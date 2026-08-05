import { z } from "zod";

export const friendRequestSchema = z
  .object({
    username: z.string().trim().min(1).max(32).optional(),
    user_id: z.string().uuid().optional(),
  })
  .refine((v) => !!v.username || !!v.user_id, {
    message: "username or user_id required",
  });

export const noteSchema = z.object({
  note: z.string().max(256),
});
