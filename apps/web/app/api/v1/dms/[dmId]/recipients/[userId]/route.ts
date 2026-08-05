import { jsonError, jsonNoContent, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

type Ctx = { params: Promise<{ dmId: string; userId: string }> };

export async function POST(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { dmId, userId } = await context.params;

  const { data: channel } = await supabase
    .from("dm_channels")
    .select("id, is_group, owner_id")
    .eq("id", dmId)
    .maybeSingle();
  if (!channel?.is_group) return jsonError("invalid", "Not a group DM", 400);
  if (channel.owner_id !== user.id) {
    return jsonError("forbidden", "Only group owner can add recipients", 403);
  }

  if (await supabase.rpc("is_blocked_either", { p_a: user.id, p_b: userId }).then((r) => r.data)) {
    return jsonError("forbidden", "Blocked", 403);
  }

  const { error } = await supabase.from("dm_participants").insert({
    dm_channel_id: dmId,
    user_id: userId,
  });
  if (error) return jsonError("add_failed", error.message, 400);
  return jsonOk({ ok: true });
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { dmId, userId } = await context.params;

  const { data: channel } = await supabase
    .from("dm_channels")
    .select("id, is_group, owner_id")
    .eq("id", dmId)
    .maybeSingle();
  if (!channel?.is_group) return jsonError("invalid", "Not a group DM", 400);

  const selfLeave = userId === user.id;
  if (!selfLeave && channel.owner_id !== user.id) {
    return jsonError("forbidden", "Only owner can remove others", 403);
  }

  const { error } = await supabase
    .from("dm_participants")
    .delete()
    .eq("dm_channel_id", dmId)
    .eq("user_id", userId);
  if (error) return jsonError("remove_failed", error.message, 400);
  return jsonNoContent();
}
