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

  const { data: canView } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.VIEW_CHANNEL,
  });
  if (!canView) return jsonError("forbidden", "Missing VIEW_CHANNEL", 403);

  const { data, error } = await db.from("forum_tags").select("*").eq("channel_id", channelId);
  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk(data ?? []);
}

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const db = supabase as unknown as Db;
  const { channelId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.MANAGE_CHANNELS,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_CHANNELS", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as { name?: string; moderated?: boolean; emoji?: string };
  if (!b.name?.trim()) return jsonError("validation_error", "name is required", 400);

  const { data, error } = await db
    .from("forum_tags")
    .insert({
      channel_id: channelId,
      name: b.name.trim(),
      moderated: b.moderated ?? false,
      emoji: b.emoji ?? null,
    })
    .select("*")
    .single();

  if (error || !data) return jsonError("create_failed", error?.message ?? "Failed", 400);
  return jsonOk(data, 201);
}
