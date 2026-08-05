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

export async function PUT(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { channelId, messageId, emoji: emojiRaw } = await context.params;
  const emoji = decodeEmoji(emojiRaw);

  if (!emoji || emoji.length > 64) {
    return jsonError("invalid", "Invalid emoji", 400);
  }

  let burst = false;
  try {
    const text = await request.text();
    if (text.trim()) {
      const body = JSON.parse(text) as { burst?: boolean };
      burst = Boolean(body.burst);
    }
  } catch {
    return jsonError("invalid_json", "Request body must be JSON", 400);
  }

  const { data: canReact } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.ADD_REACTIONS,
  });
  if (!canReact) return jsonError("forbidden", "Missing ADD_REACTIONS", 403);

  const { data: msg } = await supabase
    .from("messages")
    .select("id")
    .eq("id", messageId)
    .eq("channel_id", channelId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!msg) return jsonError("not_found", "Message not found", 404);

  const { error } = await supabase.from("message_reactions").upsert(
    {
      message_id: messageId,
      user_id: user.id,
      emoji_name: emoji,
      burst,
    },
    { onConflict: "message_id,user_id,emoji_name" },
  );

  if (error) return jsonError("react_failed", error.message, 400);
  return new Response(null, { status: 204 });
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { channelId, messageId, emoji: emojiRaw } = await context.params;
  const emoji = decodeEmoji(emojiRaw);

  const { data: msg } = await supabase
    .from("messages")
    .select("id")
    .eq("id", messageId)
    .eq("channel_id", channelId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!msg) return jsonError("not_found", "Message not found", 404);

  const { error } = await supabase
    .from("message_reactions")
    .delete()
    .eq("message_id", messageId)
    .eq("user_id", user.id)
    .eq("emoji_name", emoji);

  if (error) return jsonError("delete_failed", error.message, 400);
  return new Response(null, { status: 204 });
}
