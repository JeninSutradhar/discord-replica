import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { rolePositionsSchema } from "@/lib/validators/roles";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string }> };

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MANAGE_ROLES,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_ROLES", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = rolePositionsSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  for (const row of parsed.data.positions) {
    const { error } = await supabase
      .from("server_roles")
      .update({ position: row.position })
      .eq("id", row.id)
      .eq("server_id", serverId)
      .eq("is_everyone", false);
    if (error) return jsonError("update_failed", error.message, 400);
  }

  const { data } = await supabase
    .from("server_roles")
    .select("id, position")
    .eq("server_id", serverId)
    .order("position");

  return jsonOk(data ?? []);
}
