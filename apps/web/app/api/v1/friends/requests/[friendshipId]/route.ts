import { jsonError, jsonNoContent } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

type Ctx = { params: Promise<{ friendshipId: string }> };

/** Cancel outgoing pending request */
export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { friendshipId } = await context.params;

  const { data: row } = await supabase
    .from("friendships")
    .select("*")
    .eq("id", friendshipId)
    .maybeSingle();

  if (!row) return jsonError("not_found", "Friendship not found", 404);
  if (row.status !== "pending") return jsonError("invalid", "Not a pending request", 400);
  if (row.requested_by !== user.id) {
    return jsonError("forbidden", "Only requester can cancel", 403);
  }

  const { error } = await supabase.from("friendships").delete().eq("id", friendshipId);
  if (error) return jsonError("delete_failed", error.message, 400);
  return jsonNoContent();
}
