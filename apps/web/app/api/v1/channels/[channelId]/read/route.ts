import { jsonError, jsonNoContent, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";
import { markReadSchema } from "@/lib/validators/messages";

type Ctx = { params: Promise<{ channelId: string }> };

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { channelId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const parsed = markReadSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: canView } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.VIEW_CHANNEL,
  });
  if (!canView) {
    return jsonError("forbidden", "Missing VIEW_CHANNEL", 403);
  }

  const { data: msg } = await supabase
    .from("messages")
    .select("id, channel_id")
    .eq("id", parsed.data.message_id)
    .eq("channel_id", channelId)
    .maybeSingle();

  if (!msg) {
    return jsonError("not_found", "Message not found in this channel", 404);
  }

  const { error } = await supabase.from("channel_read_states").upsert(
    {
      user_id: user.id,
      channel_id: channelId,
      last_read_message_id: parsed.data.message_id,
      last_read_at: new Date().toISOString(),
      mention_count: 0,
    },
    { onConflict: "user_id,channel_id" },
  );

  if (error) {
    return jsonError("update_failed", error.message, 400);
  }

  return jsonNoContent();
}
