import { jsonError, jsonNoContent } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

type Ctx = { params: Promise<{ itemId: string }> };

export async function POST(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { itemId } = await context.params;

  const { error } = await supabase
    .from("notification_inbox_items")
    .update({ read_at: new Date().toISOString() })
    .eq("id", itemId)
    .eq("user_id", user.id);

  if (error) return jsonError("update_failed", error.message, 400);
  return jsonNoContent();
}
