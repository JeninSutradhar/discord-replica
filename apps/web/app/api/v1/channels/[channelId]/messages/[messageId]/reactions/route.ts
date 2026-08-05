import { jsonError } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ channelId: string; messageId: string }> };

/** Clear all reactions on a message (MANAGE_MESSAGES). */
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
    .select("id")
    .eq("id", messageId)
    .eq("channel_id", channelId)
    .maybeSingle();
  if (!msg) return jsonError("not_found", "Message not found", 404);

  const { error } = await supabase.from("message_reactions").delete().eq("message_id", messageId);
  if (error) return jsonError("delete_failed", error.message, 400);
  return new Response(null, { status: 204 });
}
