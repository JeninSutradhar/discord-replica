import { jsonError, jsonNoContent, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { markDmReadSchema } from "@/lib/validators/dms";

type Ctx = { params: Promise<{ dmId: string }> };

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { dmId } = await context.params;

  const { data: isPart } = await supabase.rpc("is_dm_participant", {
    p_dm_channel_id: dmId,
  });
  if (!isPart) return jsonError("forbidden", "Not a DM participant", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = markDmReadSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { error } = await supabase.from("dm_read_states").upsert(
    {
      user_id: user.id,
      dm_channel_id: dmId,
      last_read_message_id: parsed.data.message_id,
      last_read_at: new Date().toISOString(),
    },
    { onConflict: "user_id,dm_channel_id" },
  );

  if (error) return jsonError("read_failed", error.message, 400);
  return jsonNoContent();
}
