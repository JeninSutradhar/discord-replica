import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { toRoleDto, AuditAction } from "@/features/roles/serialize";
import { createRoleSchema, toBigIntPerm } from "@/lib/validators/roles";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId } = await context.params;

  const { data: isMember } = await supabase.rpc("is_server_member", { p_server_id: serverId });
  if (!isMember) return jsonError("forbidden", "Not a member", 403);

  const { data, error } = await supabase
    .from("server_roles")
    .select("*")
    .eq("server_id", serverId)
    .order("position", { ascending: true });

  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk((data ?? []).map(toRoleDto));
}

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { serverId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MANAGE_ROLES,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_ROLES", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = createRoleSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: maxPos } = await supabase
    .from("server_roles")
    .select("position")
    .eq("server_id", serverId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("server_roles")
    .insert({
      server_id: serverId,
      name: parsed.data.name,
      color: parsed.data.color,
      hoist: parsed.data.hoist,
      mentionable: parsed.data.mentionable,
      permissions: toBigIntPerm(parsed.data.permissions),
      position: (maxPos?.position ?? 0) + 1,
      is_everyone: false,
    })
    .select("*")
    .single();

  if (error || !data) return jsonError("create_failed", error?.message ?? "Failed", 400);

  await supabase.rpc("append_audit_log", {
    p_server_id: serverId,
    p_action_type: AuditAction.ROLE_CREATE,
    p_target_type: "role",
    p_target_id: data.id,
    p_changes: [{ name: data.name }],
  });

  return jsonOk(toRoleDto(data), 201);
}
