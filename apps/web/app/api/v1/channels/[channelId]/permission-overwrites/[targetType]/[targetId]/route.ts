import { jsonError, jsonNoContent, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { overwriteSchema, toBigIntPerm } from "@/lib/validators/roles";
import { AuditAction } from "@/features/roles/serialize";
import { Permission } from "@/lib/permissions/bits";

type Ctx = {
  params: Promise<{ channelId: string; targetType: string; targetId: string }>;
};

export async function PUT(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { channelId, targetType: rawType, targetId } = await context.params;

  if (rawType !== "role" && rawType !== "member") {
    return jsonError("invalid", "targetType must be role or member", 400);
  }
  const targetType = rawType as "role" | "member";

  const { data: canManage } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.MANAGE_ROLES,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_ROLES", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = overwriteSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const allow = toBigIntPerm(parsed.data.allow);
  const deny = toBigIntPerm(parsed.data.deny);

  const { data: existing } = await supabase
    .from("channel_permission_overwrites")
    .select("id")
    .eq("channel_id", channelId)
    .eq("target_type", targetType)
    .eq("target_id", targetId)
    .maybeSingle();

  let row;
  if (existing) {
    const { data, error } = await supabase
      .from("channel_permission_overwrites")
      .update({ allow, deny })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error || !data) return jsonError("update_failed", error?.message ?? "Failed", 400);
    row = data;
  } else {
    const { data, error } = await supabase
      .from("channel_permission_overwrites")
      .insert({
        channel_id: channelId,
        target_type: targetType,
        target_id: targetId,
        allow,
        deny,
      })
      .select("*")
      .single();
    if (error || !data) return jsonError("create_failed", error?.message ?? "Failed", 400);
    row = data;
  }

  const { data: channel } = await supabase
    .from("channels")
    .select("server_id")
    .eq("id", channelId)
    .maybeSingle();

  if (channel?.server_id) {
    await supabase.rpc("append_audit_log", {
      p_server_id: channel.server_id,
      p_action_type: existing
        ? AuditAction.CHANNEL_OVERWRITE_UPDATE
        : AuditAction.CHANNEL_OVERWRITE_CREATE,
      p_target_type: "channel",
      p_target_id: channelId,
      p_options: { target_type: targetType, target_id: targetId },
    });
  }

  return jsonOk({
    id: row.id,
    channel_id: row.channel_id,
    target_type: row.target_type,
    target_id: row.target_id,
    allow: String(row.allow),
    deny: String(row.deny),
  });
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { channelId, targetType: rawType, targetId } = await context.params;

  if (rawType !== "role" && rawType !== "member") {
    return jsonError("invalid", "targetType must be role or member", 400);
  }
  const targetType = rawType as "role" | "member";

  const { data: canManage } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.MANAGE_ROLES,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_ROLES", 403);

  const { error } = await supabase
    .from("channel_permission_overwrites")
    .delete()
    .eq("channel_id", channelId)
    .eq("target_type", targetType)
    .eq("target_id", targetId);

  if (error) return jsonError("delete_failed", error.message, 400);

  const { data: channel } = await supabase
    .from("channels")
    .select("server_id")
    .eq("id", channelId)
    .maybeSingle();
  if (channel?.server_id) {
    await supabase.rpc("append_audit_log", {
      p_server_id: channel.server_id,
      p_action_type: AuditAction.CHANNEL_OVERWRITE_DELETE,
      p_target_type: "channel",
      p_target_id: channelId,
      p_options: { target_type: targetType, target_id: targetId },
    });
  }

  return jsonNoContent();
}
