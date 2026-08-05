import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { otherUserId, toFriendshipDto } from "@/features/friends/serialize";
import type { ProfileRow } from "@/types/database";

type Ctx = { params: Promise<{ friendshipId: string }> };

export async function POST(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { friendshipId } = await context.params;

  const { data: row, error } = await supabase
    .from("friendships")
    .select("*")
    .eq("id", friendshipId)
    .maybeSingle();

  if (error || !row) return jsonError("not_found", "Friendship not found", 404);
  if (row.status !== "pending") return jsonError("invalid", "Not a pending request", 400);
  if (row.requested_by === user.id) {
    return jsonError("forbidden", "Cannot accept your own request", 403);
  }
  if (user.id !== row.user_a && user.id !== row.user_b) {
    return jsonError("forbidden", "Not a participant", 403);
  }

  const { data: updated, error: upErr } = await supabase
    .from("friendships")
    .update({ status: "accepted" })
    .eq("id", friendshipId)
    .select("*")
    .single();

  if (upErr) return jsonError("update_failed", upErr.message, 400);

  const oid = otherUserId(updated, user.id);
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", oid).single();

  return jsonOk(toFriendshipDto(updated, user.id, profile as ProfileRow));
}
