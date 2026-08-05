import { jsonError } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ channelId: string; messageId: string; emoji: string }> };

function decodeEmoji(raw: string) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** Clear all reactions of this emoji (MANAGE_MESSAGES). */
export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { channelId, messageId, emoji: emojiRaw } = await context.params;
  const emoji = decodeEmoji(emojiRaw);

  const { data: canManage } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.MANAGE_MESSAGES,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_MESSAGES", 403);

  const { error } = await supabase
    .from("message_reactions")
    .delete()
    .eq("message_id", messageId)
    .eq("emoji_name", emoji);

  if (error) return jsonError("delete_failed", error.message, 400);
  return new Response(null, { status: 204 });
}
