import { jsonError, jsonNoContent, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { toMemberDto } from "@/features/servers/members";
import { AuditAction } from "@/features/roles/serialize";
import { Permission } from "@/lib/permissions/bits";
import { patchMemberSchema } from "@/lib/validators/roles";

type Ctx = { params: Promise<{ serverId: string; userId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId, userId } = await context.params;

  const { data: isMember, error: memberCheckError } = await supabase.rpc("is_server_member", {
    p_server_id: serverId,
  });

  if (memberCheckError) {
    return jsonError("check_failed", memberCheckError.message, 400);
  }
  if (!isMember) {
    return jsonError("forbidden", "Not a member of this server", 403);
  }

  const { data: member, error } = await supabase
    .from("server_members")
    .select("*")
    .eq("server_id", serverId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return jsonError("fetch_failed", error.message, 400);
  }
  if (!member) {
    return jsonError("not_found", "Member not found", 404);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_path, status")
    .eq("id", userId)
    .maybeSingle();

  if (profileError || !profile) {
    return jsonError("not_found", "Profile not found", 404);
  }

  const { data: roleRows } = await supabase
    .from("server_member_roles")
    .select("role_id")
    .eq("server_id", serverId)
    .eq("user_id", userId);

  return jsonOk(toMemberDto(member, profile, (roleRows ?? []).map((r) => r.role_id)));
}

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { serverId, userId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = patchMemberSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: server } = await supabase
    .from("servers")
    .select("owner_id")
    .eq("id", serverId)
    .maybeSingle();
  if (!server) return jsonError("not_found", "Server not found", 404);
  if (server.owner_id === userId && parsed.data.communication_disabled_until) {
    return jsonError("forbidden", "Cannot timeout owner", 403);
  }

  const update: {
    nickname?: string | null;
    communication_disabled_until?: string | null;
  } = {};

  if (parsed.data.nickname !== undefined) {
    const { data: canNick } = await supabase.rpc("has_server_perm", {
      p_server_id: serverId,
      p_bit: Permission.MANAGE_NICKNAMES,
    });
    const self = userId === user.id;
    if (!self && !canNick) {
      return jsonError("forbidden", "Missing MANAGE_NICKNAMES", 403);
    }
    update.nickname = parsed.data.nickname;
  }

  if (parsed.data.communication_disabled_until !== undefined) {
    const { data: canMod } = await supabase.rpc("has_server_perm", {
      p_server_id: serverId,
      p_bit: Permission.MODERATE_MEMBERS,
    });
    if (!canMod) return jsonError("forbidden", "Missing MODERATE_MEMBERS", 403);
    if (userId === user.id) return jsonError("invalid", "Cannot timeout yourself", 400);
    update.communication_disabled_until = parsed.data.communication_disabled_until;
  }

  const { data: member, error } = await supabase
    .from("server_members")
    .update(update)
    .eq("server_id", serverId)
    .eq("user_id", userId)
    .select("*")
    .maybeSingle();

  if (error || !member) {
    return jsonError("update_failed", error?.message ?? "Member not found", 400);
  }

  if (parsed.data.communication_disabled_until !== undefined) {
    const isTimeout = !!parsed.data.communication_disabled_until;
    await supabase.from("moderation_cases").insert({
      server_id: serverId,
      target_user_id: userId,
      moderator_id: user.id,
      action: "timeout",
      reason: isTimeout ? "Member timed out" : "Timeout cleared",
      expires_at: parsed.data.communication_disabled_until,
    });
    await supabase.rpc("append_audit_log", {
      p_server_id: serverId,
      p_action_type: AuditAction.MEMBER_TIMEOUT,
      p_target_type: "user",
      p_target_id: userId,
      p_options: { until: parsed.data.communication_disabled_until },
    });
  } else {
    await supabase.rpc("append_audit_log", {
      p_server_id: serverId,
      p_action_type: AuditAction.MEMBER_UPDATE,
      p_target_type: "user",
      p_target_id: userId,
      p_changes: [parsed.data],
    });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_path, status")
    .eq("id", userId)
    .maybeSingle();
  const { data: roleRows } = await supabase
    .from("server_member_roles")
    .select("role_id")
    .eq("server_id", serverId)
    .eq("user_id", userId);

  return jsonOk(toMemberDto(member, profile!, (roleRows ?? []).map((r) => r.role_id)));
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { serverId, userId } = await context.params;

  const { data: canKick } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.KICK_MEMBERS,
  });
  if (!canKick) return jsonError("forbidden", "Missing KICK_MEMBERS", 403);

  const { data: server } = await supabase
    .from("servers")
    .select("owner_id")
    .eq("id", serverId)
    .maybeSingle();
  if (!server) return jsonError("not_found", "Server not found", 404);
  if (server.owner_id === userId) return jsonError("forbidden", "Cannot kick owner", 403);
  if (userId === user.id) return jsonError("invalid", "Use leave instead of kick self", 400);

  const { data: member } = await supabase
    .from("server_members")
    .select("user_id")
    .eq("server_id", serverId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!member) return jsonError("not_found", "Member not found", 404);

  const { error } = await supabase
    .from("server_members")
    .delete()
    .eq("server_id", serverId)
    .eq("user_id", userId);
  if (error) return jsonError("kick_failed", error.message, 400);

  await supabase.from("moderation_cases").insert({
    server_id: serverId,
    target_user_id: userId,
    moderator_id: user.id,
    action: "kick",
  });

  await supabase.rpc("append_audit_log", {
    p_server_id: serverId,
    p_action_type: AuditAction.MEMBER_KICK,
    p_target_type: "user",
    p_target_id: userId,
  });

  return jsonNoContent();
}
