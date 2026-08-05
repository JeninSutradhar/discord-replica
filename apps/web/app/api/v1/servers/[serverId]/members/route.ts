import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { toMemberDto } from "@/features/servers/members";

type Ctx = { params: Promise<{ serverId: string }> };

export async function GET(request: Request, context: Ctx) {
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

  const url = new URL(request.url);
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 100) || 100, 1000);
  const after = url.searchParams.get("after");
  const query = url.searchParams.get("query")?.trim();

  let q = supabase
    .from("server_members")
    .select(
      "server_id, user_id, nickname, joined_at, deaf, mute, pending, communication_disabled_until, avatar_path, banner_path, bio, accent_color, premium_since, flags",
    )
    .eq("server_id", serverId)
    .order("joined_at", { ascending: true })
    .limit(limit);

  if (after) {
    q = q.gt("joined_at", after);
  }

  const { data: members, error } = await q;
  if (error) {
    return jsonError("list_failed", error.message, 400);
  }

  const userIds = (members ?? []).map((m) => m.user_id);
  if (!userIds.length) {
    return jsonOk([]);
  }

  const { data: profiles, error: profileError } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_path, status")
    .in("id", userIds);

  if (profileError) {
    return jsonError("list_failed", profileError.message, 400);
  }

  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));

  const { data: roleRows } = await supabase
    .from("server_member_roles")
    .select("user_id, role_id")
    .eq("server_id", serverId)
    .in("user_id", userIds);

  const rolesByUser = new Map<string, string[]>();
  for (const row of roleRows ?? []) {
    const list = rolesByUser.get(row.user_id) ?? [];
    list.push(row.role_id);
    rolesByUser.set(row.user_id, list);
  }

  let result = (members ?? [])
    .map((m) => {
      const profile = profileById.get(m.user_id);
      if (!profile) return null;
      return toMemberDto(m, profile, rolesByUser.get(m.user_id) ?? []);
    })
    .filter((m): m is NonNullable<typeof m> => m !== null);

  if (query) {
    const qLower = query.toLowerCase();
    result = result.filter(
      (m) =>
        m.nickname?.toLowerCase().includes(qLower) ||
        m.user.display_name.toLowerCase().includes(qLower) ||
        m.user.username?.toLowerCase().includes(qLower),
    );
  }

  return jsonOk(result);
}
