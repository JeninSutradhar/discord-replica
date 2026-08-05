import { jsonError, jsonNoContent, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { toRoleDto, AuditAction } from "@/features/roles/serialize";
import { patchRoleSchema, toBigIntPerm } from "@/lib/validators/roles";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string; roleId: string }> };

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId, roleId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MANAGE_ROLES,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_ROLES", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = patchRoleSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: existing } = await supabase
    .from("server_roles")
    .select("*")
    .eq("id", roleId)
    .eq("server_id", serverId)
    .maybeSingle();
  if (!existing) return jsonError("not_found", "Role not found", 404);
  if (existing.managed) return jsonError("forbidden", "Cannot edit managed role", 403);

  const update: {
    name?: string;
    permissions?: number;
    color?: number;
    hoist?: boolean;
    mentionable?: boolean;
  } = {};
  if (parsed.data.name !== undefined && !existing.is_everyone) update.name = parsed.data.name;
  if (parsed.data.permissions !== undefined) {
    update.permissions = toBigIntPerm(parsed.data.permissions);
  }
  if (parsed.data.color !== undefined) update.color = parsed.data.color;
  if (parsed.data.hoist !== undefined) update.hoist = parsed.data.hoist;
  if (parsed.data.mentionable !== undefined) update.mentionable = parsed.data.mentionable;

  const { data, error } = await supabase
    .from("server_roles")
    .update(update)
    .eq("id", roleId)
    .select("*")
    .single();

  if (error || !data) return jsonError("update_failed", error?.message ?? "Failed", 400);

  await supabase.rpc("append_audit_log", {
    p_server_id: serverId,
    p_action_type: AuditAction.ROLE_UPDATE,
    p_target_type: "role",
    p_target_id: roleId,
    p_changes: [parsed.data],
  });

  return jsonOk(toRoleDto(data));
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId, roleId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MANAGE_ROLES,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_ROLES", 403);

  const { data: existing } = await supabase
    .from("server_roles")
    .select("*")
    .eq("id", roleId)
    .eq("server_id", serverId)
    .maybeSingle();
  if (!existing) return jsonError("not_found", "Role not found", 404);
  if (existing.is_everyone) return jsonError("forbidden", "Cannot delete @everyone", 403);
  if (existing.managed) return jsonError("forbidden", "Cannot delete managed role", 403);

  const { error } = await supabase.from("server_roles").delete().eq("id", roleId);
  if (error) return jsonError("delete_failed", error.message, 400);

  await supabase.rpc("append_audit_log", {
    p_server_id: serverId,
    p_action_type: AuditAction.ROLE_DELETE,
    p_target_type: "role",
    p_target_id: roleId,
    p_reason: existing.name,
  });

  return jsonNoContent();
}
