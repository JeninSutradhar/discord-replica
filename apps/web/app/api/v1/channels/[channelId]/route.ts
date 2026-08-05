import { jsonError, jsonNoContent, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { toChannelDto } from "@/features/servers/serialize";
import { patchChannelSchema } from "@/lib/validators/servers";
import type { TablesUpdate } from "@/types/database";

type Ctx = { params: Promise<{ channelId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { channelId } = await context.params;

  const { data: channel, error } = await supabase
    .from("channels")
    .select("*")
    .eq("id", channelId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) {
    return jsonError("fetch_failed", error.message, 400);
  }
  if (!channel) {
    return jsonError("not_found", "Channel not found", 404);
  }

  return jsonOk(toChannelDto(channel));
}

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { channelId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const parsed = patchChannelSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  const update: TablesUpdate<"channels"> = { ...parsed.data };

  const { data, error } = await supabase
    .from("channels")
    .update(update)
    .eq("id", channelId)
    .is("deleted_at", null)
    .select("*")
    .maybeSingle();

  if (error) {
    const status = /permission|policy/i.test(error.message) ? 403 : 400;
    return jsonError(status === 403 ? "forbidden" : "update_failed", error.message, status);
  }
  if (!data) {
    return jsonError("not_found", "Channel not found or no permission", 404);
  }

  return jsonOk(toChannelDto(data));
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { channelId } = await context.params;

  const { data, error } = await supabase
    .from("channels")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", channelId)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();

  if (error) {
    const status = /permission|policy/i.test(error.message) ? 403 : 400;
    return jsonError(status === 403 ? "forbidden" : "delete_failed", error.message, status);
  }
  if (!data) {
    return jsonError("not_found", "Channel not found or no permission", 404);
  }

  return jsonNoContent();
}
