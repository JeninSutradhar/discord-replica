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

  const { data: isMember } = await supabase.rpc("is_server_member", { p_server_id: serverId });
  if (!isMember) return jsonError("forbidden", "Not a member of this server", 403);

  const { data, error } = await db
    .from("custom_emojis")
    .select("*")
    .eq("server_id", serverId)
    .order("name", { ascending: true });

  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk(data ?? []);
}

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const db = supabase as unknown as Db;
  const { serverId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MANAGE_SERVER,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_SERVER", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as { name?: string; media_path?: string; animated?: boolean };
  if (!b.name?.trim() || !b.media_path?.trim()) {
    return jsonError("validation_error", "name and media_path are required", 400);
  }

  const { data, error } = await db
    .from("custom_emojis")
    .insert({
      server_id: serverId,
      name: b.name.trim(),
      media_path: b.media_path.trim(),
      animated: b.animated ?? false,
      created_by: user.id,
    })
    .select("*")
    .single();

  if (error || !data) return jsonError("create_failed", error?.message ?? "Failed", 400);
  return jsonOk(data, 201);
}
