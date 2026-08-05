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
    p_bit: Permission.VIEW_AUDIT_LOG,
  });
  const { data: canMod } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MODERATE_MEMBERS,
  });
  if (!canView && !canMod) {
    return jsonError("forbidden", "Missing VIEW_AUDIT_LOG or MODERATE_MEMBERS", 403);
  }

  const { data, error } = await supabase
    .from("moderation_cases")
    .select("*")
    .eq("server_id", serverId)
    .order("created_at", { ascending: false });

  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk(data ?? []);
}
