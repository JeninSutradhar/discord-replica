import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId } = await context.params;

  const { data: canView } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.BAN_MEMBERS,
  });
  const { data: canAudit } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.VIEW_AUDIT_LOG,
  });
  if (!canView && !canAudit) return jsonError("forbidden", "Missing BAN_MEMBERS", 403);

  const { data, error } = await supabase
    .from("server_bans")
    .select("server_id, user_id, reason, banned_by, created_at")
    .eq("server_id", serverId)
    .order("created_at", { ascending: false });

  if (error) return jsonError("list_failed", error.message, 400);

  const ids = [...new Set((data ?? []).map((b) => b.user_id))];
  const { data: profiles } = ids.length
    ? await supabase.from("profiles").select("id, username, display_name, avatar_path").in("id", ids)
    : { data: [] };
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));

  return jsonOk(
    (data ?? []).map((b) => ({
      user: byId.get(b.user_id) ?? { id: b.user_id },
      reason: b.reason,
      banned_by: b.banned_by,
      created_at: b.created_at,
    })),
  );
}
