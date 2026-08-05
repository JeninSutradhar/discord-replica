import { jsonError, jsonNoContent, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { enrichMessages, toMessageDto } from "@/features/messages/serialize";
import { Permission } from "@/lib/permissions/bits";
import { patchMessageSchema } from "@/lib/validators/messages";
import type { ProfileRow } from "@/types/database";

type Ctx = { params: Promise<{ channelId: string; messageId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { channelId, messageId } = await context.params;

  const { data: msg, error } = await supabase
    .from("messages")
    .select("*")
    .eq("id", messageId)
    .eq("channel_id", channelId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) return jsonError("fetch_failed", error.message, 400);
  if (!msg) return jsonError("not_found", "Message not found", 404);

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
  return jsonOk(dto ?? toMessageDto(msg, authors.get(msg.author_id ?? "") ?? null));
}

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { channelId, messageId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const parsed = patchMessageSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: existing } = await supabase
    .from("messages")
    .select("id, author_id")
    .eq("id", messageId)
    .eq("channel_id", channelId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!existing) return jsonError("not_found", "Message not found", 404);
  if (existing.author_id !== user.id) {
    return jsonError("forbidden", "Only the author can edit this message", 403);
  }

  const { data, error } = await supabase
    .from("messages")
    .update({
      content: parsed.data.content,
      edited_at: new Date().toISOString(),
    })
    .eq("id", messageId)
    .select("*")
    .single();

  if (error || !data) {
    return jsonError("update_failed", error?.message ?? "Update failed", 400);
  }

  const { data: author } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  const authors = new Map(author ? [[author.id, author as ProfileRow]] : []);
  const [dto] = await enrichMessages(supabase, [data], user.id, authors);
  return jsonOk(dto ?? toMessageDto(data, author));
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { channelId, messageId } = await context.params;

  const { data: existing } = await supabase
    .from("messages")
    .select("id, author_id, channel_id")
    .eq("id", messageId)
    .eq("channel_id", channelId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!existing) return jsonError("not_found", "Message not found", 404);

  if (existing.author_id !== user.id) {
    const { data: canManage } = await supabase.rpc("has_perm", {
      p_channel_id: channelId,
      p_bit: Permission.MANAGE_MESSAGES,
    });
    if (!canManage) {
      return jsonError("forbidden", "Cannot delete this message", 403);
    }
  }

  const { data: ok, error } = await supabase.rpc("soft_delete_message", {
    p_message_id: messageId,
  });

  if (error) {
    return jsonError("delete_failed", error.message, 400);
  }
  if (!ok) {
    return jsonError("not_found", "Message not found", 404);
  }

  return jsonNoContent();
}
