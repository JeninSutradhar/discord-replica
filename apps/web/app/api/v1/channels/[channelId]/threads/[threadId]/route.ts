import { jsonError, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ channelId: string; threadId: string }> };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const db = supabase as unknown as Db;
  const { channelId, threadId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.MANAGE_THREADS,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_THREADS", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as { archived?: boolean; locked?: boolean };

  const { data: thread } = await supabase
    .from("channels")
    .select("id, parent_id, type")
    .eq("id", threadId)
    .eq("parent_id", channelId)
    .maybeSingle();
  if (!thread) return jsonError("not_found", "Thread not found", 404);

  const update: Record<string, unknown> = {};
  if (typeof b.archived === "boolean") {
    update.archived = b.archived;
    if (b.archived) update.archive_timestamp = new Date().toISOString();
  }
  if (typeof b.locked === "boolean") update.locked = b.locked;

  if (!Object.keys(update).length) {
    return jsonError("validation_error", "Nothing to update", 400);
  }

  const { data, error } = await db
    .from("thread_metadata")
    .update(update)
    .eq("channel_id", threadId)
    .select("*")
    .single();

  if (error || !data) return jsonError("update_failed", error?.message ?? "Failed", 400);
  return jsonOk(data);
}
