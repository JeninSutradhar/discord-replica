import { jsonError, jsonNoContent, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

type Ctx = { params: Promise<{ userId: string }> };

export async function POST(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { userId } = await context.params;

  if (userId === user.id) return jsonError("invalid", "Cannot block yourself", 400);

  const { data: target } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!target) return jsonError("not_found", "User not found", 404);

  const { data: existing } = await supabase
    .from("user_blocks")
    .select("blocker_id")
    .eq("blocker_id", user.id)
    .eq("blocked_id", userId)
    .maybeSingle();
  if (existing) return jsonError("already_blocked", "Already blocked", 409);

  const a = user.id < userId ? user.id : userId;
  const b = user.id < userId ? userId : user.id;
  await supabase.from("friendships").delete().eq("user_a", a).eq("user_b", b);

  const { data: row, error } = await supabase
    .from("user_blocks")
    .insert({ blocker_id: user.id, blocked_id: userId })
    .select("*")
    .single();

  if (error) return jsonError("block_failed", error.message, 400);
  return jsonOk(row, 201);
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { userId } = await context.params;

  const { error } = await supabase
    .from("user_blocks")
    .delete()
    .eq("blocker_id", user.id)
    .eq("blocked_id", userId);

  if (error) return jsonError("unblock_failed", error.message, 400);
  return jsonNoContent();
}
