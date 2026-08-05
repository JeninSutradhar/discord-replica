import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { enrichMessages } from "@/features/messages/serialize";
import { Permission } from "@/lib/permissions/bits";
import type { ProfileRow } from "@/types/database";

type Ctx = { params: Promise<{ channelId: string; messageId: string }> };

const PIN_CAP = 50;

export async function PUT(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { channelId, messageId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.MANAGE_MESSAGES,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_MESSAGES", 403);

  const { data: msg } = await supabase
    .from("messages")
    .select("*")
    .eq("id", messageId)
    .eq("channel_id", channelId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!msg) return jsonError("not_found", "Message not found", 404);
  if (msg.pinned) {
    const authors = new Map<string, ProfileRow>();
    if (msg.author_id) {
      const { data: author } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", msg.author_id)
        .maybeSingle();
      if (author) authors.set(author.id, author);
    }
    const [dto] = await enrichMessages(supabase, [msg], user.id, authors);
    return jsonOk(dto);
  }

  const { count } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("channel_id", channelId)
    .eq("pinned", true)
    .is("deleted_at", null);

  if ((count ?? 0) >= PIN_CAP) {
    return jsonError("pin_cap", `Channel pin limit of ${PIN_CAP} reached`, 400);
  }

  const now = new Date().toISOString();
  const { data: updated, error } = await supabase
    .from("messages")
    .update({ pinned: true, pinned_at: now, pinned_by: user.id })
    .eq("id", messageId)
    .select("*")
    .single();

  if (error || !updated) return jsonError("pin_failed", error?.message ?? "Failed", 400);

  await supabase.from("channels").update({ last_pin_timestamp: now }).eq("id", channelId);

  const authors = new Map<string, ProfileRow>();
  if (updated.author_id) {
    const { data: author } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", updated.author_id)
      .maybeSingle();
    if (author) authors.set(author.id, author);
  }
  const [dto] = await enrichMessages(supabase, [updated], user.id, authors);
  return jsonOk(dto);
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { channelId, messageId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.MANAGE_MESSAGES,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_MESSAGES", 403);

  const { data: msg } = await supabase
    .from("messages")
    .select("id, pinned")
    .eq("id", messageId)
    .eq("channel_id", channelId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!msg) return jsonError("not_found", "Message not found", 404);

  if (msg.pinned) {
    const { error } = await supabase
      .from("messages")
      .update({ pinned: false, pinned_at: null, pinned_by: null })
      .eq("id", messageId);
    if (error) return jsonError("unpin_failed", error.message, 400);
  }

  return new Response(null, { status: 204 });
}
