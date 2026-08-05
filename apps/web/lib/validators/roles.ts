import { z } from "zod";

export const createRoleSchema = z.object({
  name: z.string().trim().min(1).max(100),
  color: z.number().int().min(0).optional().default(0),
  hoist: z.boolean().optional().default(false),
  mentionable: z.boolean().optional().default(false),
  permissions: z.union([z.string(), z.number()]).optional().default("0"),
});

export const patchRoleSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    color: z.number().int().min(0).optional(),
    hoist: z.boolean().optional(),
    mentionable: z.boolean().optional(),
    permissions: z.union([z.string(), z.number()]).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "At least one field required" });

export const rolePositionsSchema = z.object({
  positions: z
    .array(z.object({ id: z.string().uuid(), position: z.number().int() }))
    .min(1),
});

export const memberRolesSchema = z.object({
  role_ids: z.array(z.string().uuid()),
});

export const overwriteSchema = z.object({
  allow: z.union([z.string(), z.number()]).default("0"),
  deny: z.union([z.string(), z.number()]).default("0"),
});

export const banSchema = z.object({
  reason: z.string().max(512).nullable().optional(),
  delete_message_seconds: z.number().int().min(0).max(604800).optional(),
});

export const transferOwnershipSchema = z.object({
  user_id: z.string().uuid(),
});

export const patchMemberSchema = z
  .object({
    nickname: z.string().trim().max(32).nullable().optional(),
    communication_disabled_until: z.string().datetime().nullable().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "At least one field required" });

export function toBigIntPerm(v: string | number | undefined | null): number {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
