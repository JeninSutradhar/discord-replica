import { jsonError, jsonOk, jsonNoContent, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { toDmMessageDto } from "@/features/dms/serialize";
import { patchDmMessageSchema } from "@/lib/validators/dms";
import type { ProfileRow } from "@/types/database";

type Ctx = { params: Promise<{ dmId: string; messageId: string }> };

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { dmId, messageId } = await context.params;

  const { data: isPart } = await supabase.rpc("is_dm_participant", {
    p_dm_channel_id: dmId,
  });
  if (!isPart) return jsonError("forbidden", "Not a DM participant", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = patchDmMessageSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: existing } = await supabase
    .from("dm_messages")
    .select("*")
    .eq("id", messageId)
    .eq("dm_channel_id", dmId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!existing) return jsonError("not_found", "Message not found", 404);
  if (existing.author_id !== user.id) return jsonError("forbidden", "Not the author", 403);

  const { data: row, error } = await supabase
    .from("dm_messages")
    .update({ content: parsed.data.content, edited_at: new Date().toISOString() })
    .eq("id", messageId)
    .select("*")
    .single();

  if (error) return jsonError("update_failed", error.message, 400);

  const { data: author } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return jsonOk(toDmMessageDto(row, author as ProfileRow));
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { dmId, messageId } = await context.params;

  const { data: isPart } = await supabase.rpc("is_dm_participant", {
    p_dm_channel_id: dmId,
  });
  if (!isPart) return jsonError("forbidden", "Not a DM participant", 403);

  const { data: existing } = await supabase
    .from("dm_messages")
    .select("author_id")
    .eq("id", messageId)
    .eq("dm_channel_id", dmId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!existing) return jsonError("not_found", "Message not found", 404);
  if (existing.author_id !== user.id) return jsonError("forbidden", "Not the author", 403);

  const { error } = await supabase.rpc("soft_delete_dm_message", {
    p_message_id: messageId,
  });
  if (error) return jsonError("delete_failed", error.message, 400);
  return jsonNoContent();
}
