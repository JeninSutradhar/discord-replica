import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { memberRolesSchema } from "@/lib/validators/roles";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string; userId: string }> };

export async function PUT(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId, userId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MANAGE_ROLES,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_ROLES", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = memberRolesSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: member } = await supabase
    .from("server_members")
    .select("user_id")
    .eq("server_id", serverId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!member) return jsonError("not_found", "Member not found", 404);

  const { data: everyone } = await supabase
    .from("server_roles")
    .select("id")
    .eq("server_id", serverId)
    .eq("is_everyone", true)
    .maybeSingle();

  const { data: roles } = await supabase
    .from("server_roles")
    .select("id, is_everyone")
    .eq("server_id", serverId)
    .in("id", parsed.data.role_ids.length ? parsed.data.role_ids : ["00000000-0000-0000-0000-000000000000"]);

  const validIds = new Set((roles ?? []).filter((r) => !r.is_everyone).map((r) => r.id));
  for (const id of parsed.data.role_ids) {
    if (!validIds.has(id)) {
      return jsonError("invalid_role", `Role ${id} invalid for this server`, 400);
    }
  }

  await supabase
    .from("server_member_roles")
    .delete()
    .eq("server_id", serverId)
    .eq("user_id", userId);

  const rows = parsed.data.role_ids.map((role_id) => ({
    server_id: serverId,
    user_id: userId,
    role_id,
  }));
  if (rows.length) {
    const { error } = await supabase.from("server_member_roles").insert(rows);
    if (error) return jsonError("assign_failed", error.message, 400);
  }

  return jsonOk({
    user_id: userId,
    role_ids: parsed.data.role_ids,
    everyone_role_id: everyone?.id ?? null,
  });
}
