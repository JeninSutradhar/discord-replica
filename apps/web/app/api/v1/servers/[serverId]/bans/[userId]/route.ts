import { jsonError, jsonNoContent, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { banSchema } from "@/lib/validators/roles";
import { AuditAction } from "@/features/roles/serialize";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string; userId: string }> };

export async function PUT(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { serverId, userId } = await context.params;

  const { data: canBan } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.BAN_MEMBERS,
  });
  if (!canBan) return jsonError("forbidden", "Missing BAN_MEMBERS", 403);

  const { data: server } = await supabase
    .from("servers")
    .select("owner_id")
    .eq("id", serverId)
    .maybeSingle();
  if (!server) return jsonError("not_found", "Server not found", 404);
  if (server.owner_id === userId) return jsonError("forbidden", "Cannot ban owner", 403);
  if (userId === user.id) return jsonError("invalid", "Cannot ban yourself", 400);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = banSchema.safeParse(body ?? {});
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { error: banErr } = await supabase.from("server_bans").upsert({
    server_id: serverId,
    user_id: userId,
    reason: parsed.data.reason ?? null,
    banned_by: user.id,
  });
  if (banErr) return jsonError("ban_failed", banErr.message, 400);

  await supabase.from("server_members").delete().eq("server_id", serverId).eq("user_id", userId);

  await supabase.from("moderation_cases").insert({
    server_id: serverId,
    target_user_id: userId,
    moderator_id: user.id,
    action: "ban",
    reason: parsed.data.reason ?? null,
  });

  await supabase.rpc("append_audit_log", {
    p_server_id: serverId,
    p_action_type: AuditAction.MEMBER_BAN_ADD,
    p_target_type: "user",
    p_target_id: userId,
    p_reason: parsed.data.reason ?? undefined,
  });

  return jsonOk({ banned: true });
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { serverId, userId } = await context.params;

  const { data: canBan } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.BAN_MEMBERS,
  });
  if (!canBan) return jsonError("forbidden", "Missing BAN_MEMBERS", 403);

  const { error } = await supabase
    .from("server_bans")
    .delete()
    .eq("server_id", serverId)
    .eq("user_id", userId);
  if (error) return jsonError("unban_failed", error.message, 400);

  await supabase.from("moderation_cases").insert({
    server_id: serverId,
    target_user_id: userId,
    moderator_id: user.id,
    action: "unban",
  });

  await supabase.rpc("append_audit_log", {
    p_server_id: serverId,
    p_action_type: AuditAction.MEMBER_BAN_REMOVE,
    p_target_type: "user",
    p_target_id: userId,
  });

  return jsonNoContent();
}
