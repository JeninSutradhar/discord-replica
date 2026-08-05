import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { friendRequestSchema } from "@/lib/validators/friends";
import { toFriendshipDto } from "@/features/friends/serialize";
import type { ProfileRow } from "@/types/database";

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = friendRequestSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  let target: ProfileRow | null = null;
  if (parsed.data.user_id) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", parsed.data.user_id)
      .is("deleted_at", null)
      .maybeSingle();
    target = data as ProfileRow | null;
  } else if (parsed.data.username) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", parsed.data.username)
      .is("deleted_at", null)
      .maybeSingle();
    target = data as ProfileRow | null;
  }

  if (!target) return jsonError("not_found", "User not found", 404);
  if (target.id === user.id) return jsonError("invalid", "Cannot friend yourself", 400);

  const { data: blocked } = await supabase.rpc("is_blocked_either", {
    p_a: user.id,
    p_b: target.id,
  });
  if (blocked) return jsonError("forbidden", "Blocked", 403);

  const a = user.id < target.id ? user.id : target.id;
  const b = user.id < target.id ? target.id : user.id;

  const { data: existing } = await supabase
    .from("friendships")
    .select("*")
    .eq("user_a", a)
    .eq("user_b", b)
    .maybeSingle();

  if (existing) {
    if (existing.status === "accepted") {
      return jsonError("already_friends", "Already friends", 409);
    }
    return jsonError("already_pending", "Friend request already pending", 409);
  }

  const { data: row, error } = await supabase
    .from("friendships")
    .insert({
      user_a: a,
      user_b: b,
      status: "pending",
      requested_by: user.id,
    })
    .select("*")
    .single();

  if (error) return jsonError("create_failed", error.message, 400);

  return jsonOk(toFriendshipDto(row, user.id, target), 201);
}
