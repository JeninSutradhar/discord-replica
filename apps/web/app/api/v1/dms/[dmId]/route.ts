import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { toDmChannelDto } from "@/features/dms/serialize";
import { patchGroupDmSchema } from "@/lib/validators/dms";
import type { ProfileRow } from "@/types/database";

type Ctx = { params: Promise<{ dmId: string }> };

async function loadDto(
  supabase: Awaited<ReturnType<typeof import("@/lib/supabase/server").createClient>>,
  dmId: string,
  me: string,
) {
  const { data: channel } = await supabase
    .from("dm_channels")
    .select("*")
    .eq("id", dmId)
    .maybeSingle();
  if (!channel) return null;
  const { data: parts } = await supabase
    .from("dm_participants")
    .select("user_id")
    .eq("dm_channel_id", dmId);
  const ids = (parts ?? []).map((p) => p.user_id).filter((id) => id !== me);
  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  let preview: string | null = null;
  if (channel.last_message_id) {
    const { data: msg } = await supabase
      .from("dm_messages")
      .select("content")
      .eq("id", channel.last_message_id)
      .maybeSingle();
    preview = msg?.content ?? null;
  }
  return toDmChannelDto(channel, (profiles ?? []) as ProfileRow[], preview);
}

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { dmId } = await context.params;

  const { data: isPart } = await supabase.rpc("is_dm_participant", {
    p_dm_channel_id: dmId,
  });
  if (!isPart) return jsonError("forbidden", "Not a DM participant", 403);

  const dto = await loadDto(supabase, dmId, user.id);
  if (!dto) return jsonError("not_found", "DM not found", 404);
  return jsonOk(dto);
}

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { dmId } = await context.params;

  const { data: isPart } = await supabase.rpc("is_dm_participant", {
    p_dm_channel_id: dmId,
  });
  if (!isPart) return jsonError("forbidden", "Not a DM participant", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = patchGroupDmSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: channel } = await supabase
    .from("dm_channels")
    .select("id, is_group, owner_id")
    .eq("id", dmId)
    .maybeSingle();
  if (!channel?.is_group) return jsonError("invalid", "Not a group DM", 400);
  if (channel.owner_id && channel.owner_id !== user.id) {
    return jsonError("forbidden", "Only group owner can rename", 403);
  }

  const { error } = await supabase
    .from("dm_channels")
    .update({ name: parsed.data.name ?? null })
    .eq("id", dmId);
  if (error) return jsonError("update_failed", error.message, 400);

  const dto = await loadDto(supabase, dmId, user.id);
  return jsonOk(dto);
}
