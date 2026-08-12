import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { toChannelDto } from "@/features/servers/serialize";
import { createChannelSchema } from "@/lib/validators/servers";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId } = await context.params;

  const { data: isMember, error: memberCheckError } = await supabase.rpc("is_server_member", {
    p_server_id: serverId,
  });

  if (memberCheckError) {
    return jsonError("check_failed", memberCheckError.message, 400);
  }
  if (!isMember) {
    return jsonError("forbidden", "Not a member of this server", 403);
  }

  const { data: channels, error } = await supabase
    .from("channels")
    .select("*")
    .eq("server_id", serverId)
    .is("deleted_at", null)
    .order("position", { ascending: true });

  if (error) {
    return jsonError("list_failed", error.message, 400);
  }

  return jsonOk((channels ?? []).map(toChannelDto));
}

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const parsed = createChannelSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  const { data: isMember } = await supabase.rpc("is_server_member", {
    p_server_id: serverId,
  });
  if (!isMember) {
    return jsonError("forbidden", "Not a member of this server", 403);
  }

  const { data: canManage } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MANAGE_CHANNELS,
  });
  if (!canManage) {
    return jsonError("forbidden", "Missing MANAGE_CHANNELS permission", 403);
  }

  let position = parsed.data.position;
  if (position === undefined) {
    const { data: maxRow } = await supabase
      .from("channels")
      .select("position")
      .eq("server_id", serverId)
      .is("deleted_at", null)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    position = (maxRow?.position ?? -1) + 1;
  }

  const { data, error } = await supabase
    .from("channels")
    .insert({
      server_id: serverId,
      name: parsed.data.name,
      type: parsed.data.type,
      parent_id: parsed.data.parent_id ?? null,
      topic: parsed.data.topic ?? null,
      nsfw: parsed.data.nsfw ?? false,
      bitrate: parsed.data.bitrate ?? null,
      user_limit: parsed.data.user_limit ?? null,
      rate_limit_per_user: parsed.data.rate_limit_per_user ?? 0,
      position,
    })
    .select("*")
    .single();

  if (error) {
    if (/row-level security|permission|policy/i.test(error.message)) {
      return jsonError("forbidden", "Missing MANAGE_CHANNELS permission", 403);
    }
    return jsonError("create_failed", error.message, 400);
  }

  return jsonOk(toChannelDto(data), 201);
}
