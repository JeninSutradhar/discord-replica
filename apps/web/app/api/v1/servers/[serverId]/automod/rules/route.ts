import { jsonError, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string }> };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const db = supabase as unknown as Db;
  const { serverId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MANAGE_SERVER,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_SERVER", 403);

  const { data, error } = await db
    .from("automod_rules")
    .select("*")
    .eq("server_id", serverId)
    .order("position", { ascending: true });

  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk(data ?? []);
}

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const db = supabase as unknown as Db;
  const { serverId } = await context.params;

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
  };
  if (!b.name?.trim()) return jsonError("validation_error", "name is required", 400);

  const { data, error } = await db
    .from("automod_rules")
    .insert({
      server_id: serverId,
      name: b.name.trim(),
      trigger_type: b.trigger_type ?? 1,
      trigger_metadata: b.trigger_metadata ?? {},
      actions: b.actions ?? [],
      enabled: b.enabled ?? true,
    })
    .select("*")
    .single();

  if (error || !data) return jsonError("create_failed", error?.message ?? "Failed", 400);
  return jsonOk(data, 201);
}
