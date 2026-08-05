import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { channelPositionsSchema } from "@/lib/validators/servers";

type Ctx = { params: Promise<{ serverId: string }> };

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const parsed = channelPositionsSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  for (const item of parsed.data.positions) {
    const update: { position: number; parent_id?: string | null } = {
      position: item.position,
    };
    if (item.parent_id !== undefined) {
      update.parent_id = item.parent_id;
    }

    const { error } = await supabase
      .from("channels")
      .update(update)
      .eq("id", item.id)
      .eq("server_id", serverId)
      .is("deleted_at", null);

    if (error) {
      const status = /permission|policy/i.test(error.message) ? 403 : 400;
      return jsonError(status === 403 ? "forbidden" : "update_failed", error.message, status);
    }
  }

  const { data: channels, error: listError } = await supabase
    .from("channels")
    .select("id, position, parent_id")
    .eq("server_id", serverId)
    .is("deleted_at", null)
    .order("position", { ascending: true });

  if (listError) {
    return jsonError("list_failed", listError.message, 400);
  }

  return jsonOk(channels ?? []);
}
