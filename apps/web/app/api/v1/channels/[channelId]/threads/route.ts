import { jsonError, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ channelId: string }> };

const THREAD_TYPES = ["public_thread", "private_thread", "news_thread"] as const;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

export async function GET(request: Request, context: Ctx) {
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

  const archived = new URL(request.url).searchParams.get("archived") === "1";

  const { data, error } = await db
    .from("channels")
    .select("*, thread_metadata(*)")
    .eq("parent_id", channelId)
    .in("type", [...THREAD_TYPES])
    .is("deleted_at", null);
  if (error) return jsonError("list_failed", error.message, 400);

  const rows = (data ?? []).filter((row: { thread_metadata?: { archived?: boolean } | null }) => {
    const meta = Array.isArray(row.thread_metadata) ? row.thread_metadata[0] : row.thread_metadata;
    return Boolean(meta?.archived) === archived;
  });

  return jsonOk(rows);
}

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const db = supabase as unknown as Db;
  const { channelId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as {
    name?: string;
    message_id?: string;
    type?: string;
  };
  if (!b.name?.trim()) return jsonError("validation_error", "name is required", 400);

  const { data: canCreate } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.CREATE_PUBLIC_THREADS,
  });
  if (!canCreate) return jsonError("forbidden", "Missing CREATE_PUBLIC_THREADS", 403);

  const { data: parent } = await supabase
    .from("channels")
    .select("id, server_id")
    .eq("id", channelId)
    .maybeSingle();
  if (!parent?.server_id) return jsonError("not_found", "Parent channel not found", 404);

  const threadType = b.type === "public_thread" || !b.type ? "public_thread" : b.type;
  if (!THREAD_TYPES.includes(threadType as (typeof THREAD_TYPES)[number])) {
    return jsonError("validation_error", "Invalid thread type", 400);
  }

  const { data: channel, error: chErr } = await db
    .from("channels")
    .insert({
      server_id: parent.server_id,
      parent_id: channelId,
      name: b.name.trim(),
      type: threadType,
      position: 0,
    })
    .select("*")
    .single();

  if (chErr || !channel) {
    if (chErr && /row-level security|permission|policy/i.test(chErr.message)) {
      return jsonError("forbidden", "Missing permission to create threads", 403);
    }
    return jsonError("create_failed", chErr?.message ?? "Failed to create thread", 400);
  }

  const { error: metaErr } = await db.from("thread_metadata").insert({
    channel_id: channel.id,
  });
  if (metaErr) {
    await supabase.from("channels").delete().eq("id", channel.id);
    return jsonError("create_failed", metaErr.message, 400);
  }

  await db.from("thread_members").insert({
    thread_id: channel.id,
    user_id: user.id,
  });

  if (b.message_id) {
    await supabase
      .from("messages")
      .update({ thread_id: channel.id })
      .eq("id", b.message_id)
      .eq("channel_id", channelId);
  }

  const { data: meta } = await db
    .from("thread_metadata")
    .select("*")
    .eq("channel_id", channel.id)
    .maybeSingle();

  return jsonOk({ ...channel, thread_metadata: meta }, 201);
}
