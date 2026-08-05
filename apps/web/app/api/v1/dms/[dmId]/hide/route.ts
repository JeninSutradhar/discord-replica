import { jsonError, jsonNoContent } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

type Ctx = { params: Promise<{ dmId: string }> };

export async function POST(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { dmId } = await context.params;

  const { data: isPart } = await supabase.rpc("is_dm_participant", {
    p_dm_channel_id: dmId,
  });
  if (!isPart) return jsonError("forbidden", "Not a DM participant", 403);

  const { error } = await supabase
    .from("dm_participants")
    .update({ hidden: true })
    .eq("dm_channel_id", dmId)
    .eq("user_id", user.id);

  if (error) return jsonError("hide_failed", error.message, 400);
  return jsonNoContent();
}
