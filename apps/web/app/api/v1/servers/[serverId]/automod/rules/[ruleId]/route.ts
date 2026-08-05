import { jsonError, jsonNoContent, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string; ruleId: string }> };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const db = supabase as unknown as Db;
  const { serverId, ruleId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MANAGE_SERVER,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_SERVER", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as {
    name?: string;
    trigger_type?: number;
    trigger_metadata?: Record<string, unknown>;
    actions?: unknown[];
    enabled?: boolean;
    position?: number;
  };

  const update: Record<string, unknown> = {};
  if (b.name !== undefined) update.name = b.name;
  if (b.trigger_type !== undefined) update.trigger_type = b.trigger_type;
  if (b.trigger_metadata !== undefined) update.trigger_metadata = b.trigger_metadata;
  if (b.actions !== undefined) update.actions = b.actions;
  if (b.enabled !== undefined) update.enabled = b.enabled;
  if (b.position !== undefined) update.position = b.position;

  if (!Object.keys(update).length) {
    return jsonError("validation_error", "Nothing to update", 400);
  }

  const { data, error } = await db
    .from("automod_rules")
    .update(update)
    .eq("id", ruleId)
    .eq("server_id", serverId)
    .select("*")
    .maybeSingle();

  if (error) return jsonError("update_failed", error.message, 400);
  if (!data) return jsonError("not_found", "Rule not found", 404);
  return jsonOk(data);
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const db = supabase as unknown as Db;
  const { serverId, ruleId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MANAGE_SERVER,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_SERVER", 403);

  const { error, count } = await db
    .from("automod_rules")
    .delete({ count: "exact" })
    .eq("id", ruleId)
    .eq("server_id", serverId);

  if (error) return jsonError("delete_failed", error.message, 400);
  if (count === 0) return jsonError("not_found", "Rule not found", 404);
  return jsonNoContent();
}
