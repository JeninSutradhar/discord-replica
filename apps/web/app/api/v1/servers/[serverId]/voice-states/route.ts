import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { avatarPublicUrl } from "@/features/uploads/urls";

type Ctx = { params: Promise<{ serverId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId } = await context.params;

  const { data: isMember } = await supabase.rpc("is_server_member", { p_server_id: serverId });
  if (!isMember) return jsonError("forbidden", "Not a member of this server", 403);

  const { data: states, error } = await supabase
    .from("voice_states")
    .select("server_id, channel_id, user_id, self_mute, self_deaf, mute, deaf, updated_at")
    .eq("server_id", serverId);

  if (error) return jsonError("list_failed", error.message, 400);

  const userIds = [...new Set((states ?? []).map((s) => s.user_id))];
  const profilesById = new Map<
    string,
    {
      id: string;
      username: string;
      display_name: string | null;
      avatar_url: string | null;
      status: string;
    }
  >();

  if (userIds.length) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_path, status")
      .in("id", userIds);
    for (const p of profiles ?? []) {
      profilesById.set(p.id, {
        id: p.id,
        username: p.username,
        display_name: p.display_name,
        avatar_url: avatarPublicUrl(p.avatar_path),
        status: p.status,
      });
    }
  }

  const rows = (states ?? []).map((row) => ({
    server_id: row.server_id,
    channel_id: row.channel_id,
    user_id: row.user_id,
    self_mute: row.self_mute,
    self_deaf: row.self_deaf,
    mute: row.mute,
    deaf: row.deaf,
    updated_at: row.updated_at,
    user: profilesById.get(row.user_id) ?? null,
  }));

  return jsonOk(rows);
}
