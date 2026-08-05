import { createHash, randomBytes } from "crypto";
import { jsonError, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ channelId: string }> };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const db = supabase as unknown as Db;
  const { channelId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.MANAGE_SERVER,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_SERVER", 403);

  const { data, error } = await db
    .from("webhooks")
    .select("id, type, server_id, channel_id, name, avatar_path, token_hint, created_at")
    .eq("channel_id", channelId)
    .order("created_at", { ascending: false });

  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk(data ?? []);
}

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const db = supabase as unknown as Db;
  const { channelId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as { name?: string };
  if (!b.name?.trim()) return jsonError("validation_error", "name is required", 400);

  const { data: channel } = await supabase
    .from("channels")
    .select("id, server_id")
    .eq("id", channelId)
    .maybeSingle();
  if (!channel?.server_id) return jsonError("not_found", "Channel not found", 404);

  const { data: canManage } = await supabase.rpc("has_server_perm", {
    p_server_id: channel.server_id,
    p_bit: Permission.MANAGE_SERVER,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_SERVER", 403);

  const token = randomBytes(32).toString("hex");
  const token_hash = createHash("sha256").update(token).digest("hex");
  const token_hint = token.slice(-6);

  const { data, error } = await db
    .from("webhooks")
    .insert({
      channel_id: channelId,
      server_id: channel.server_id,
      name: b.name.trim(),
      token_hash,
      token_hint,
      type: "incoming",
    })
    .select("id, type, server_id, channel_id, name, avatar_path, token_hint, created_at")
    .single();

  if (error || !data) return jsonError("create_failed", error?.message ?? "Failed", 400);
  return jsonOk({ ...data, token }, 201);
}
