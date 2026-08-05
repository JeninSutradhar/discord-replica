import { jsonError, jsonNoContent } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

type Ctx = { params: Promise<{ userId: string }> };

/** Unfriend */
export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { userId } = await context.params;

  if (userId === user.id) return jsonError("invalid", "Cannot unfriend yourself", 400);

  const a = user.id < userId ? user.id : userId;
  const b = user.id < userId ? userId : user.id;

  const { data: row } = await supabase
    .from("friendships")
    .select("id, status")
    .eq("user_a", a)
    .eq("user_b", b)
    .maybeSingle();

  if (!row || row.status !== "accepted") {
    return jsonError("not_found", "Friendship not found", 404);
  }

  const { error } = await supabase.from("friendships").delete().eq("id", row.id);
  if (error) return jsonError("delete_failed", error.message, 400);
  return jsonNoContent();
}
