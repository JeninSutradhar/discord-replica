import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string }> };

export async function GET(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId } = await context.params;

  const { data: canView } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.VIEW_AUDIT_LOG,
  });
  if (!canView) return jsonError("forbidden", "Missing VIEW_AUDIT_LOG", 403);

  const url = new URL(request.url);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 50) || 50, 1), 100);

  const { data, error } = await supabase
    .from("audit_log_entries")
    .select("*")
    .eq("server_id", serverId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk(data ?? []);
}
