import { z } from "zod";

const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "discord",
  "everyone",
  "here",
  "me",
  "nitro",
  "support",
  "system",
]);

export const usernameSchema = z
  .string()
  .min(2)
  .max(32)
  .regex(/^[a-z0-9_]+$/, "Username must be lowercase letters, numbers, or underscores")
  .refine((v) => !RESERVED_USERNAMES.has(v), "Username is reserved");

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  username: usernameSchema,
  display_name: z.string().min(1).max(32),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
