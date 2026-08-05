import { jsonError, jsonNoContent, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { toServerDto } from "@/features/servers/serialize";
import { patchServerSchema } from "@/lib/validators/servers";
import type { TablesUpdate } from "@/types/database";
import { z } from "zod";

type Ctx = { params: Promise<{ serverId: string }> };

const deleteServerSchema = z.object({
  confirm_name: z.string().min(1),
});

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId } = await context.params;

  const { data: server, error } = await supabase
    .from("servers")
    .select("*")
    .eq("id", serverId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) {
    return jsonError("fetch_failed", error.message, 400);
  }
  if (!server) {
    return jsonError("not_found", "Server not found", 404);
  }

  return jsonOk(toServerDto(server));
}

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const parsed = patchServerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  const update: TablesUpdate<"servers"> = { ...parsed.data };

  const { data, error } = await supabase
    .from("servers")
    .update(update)
    .eq("id", serverId)
    .is("deleted_at", null)
    .select("*")
    .maybeSingle();

  if (error) {
    const status = error.code === "42501" || /permission|policy/i.test(error.message) ? 403 : 400;
    return jsonError(status === 403 ? "forbidden" : "update_failed", error.message, status);
  }
  if (!data) {
    return jsonError("not_found", "Server not found or no permission", 404);
  }

  return jsonOk(toServerDto(data));
}

export async function DELETE(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { serverId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const parsed = deleteServerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  const { data: server, error: fetchError } = await supabase
    .from("servers")
    .select("id, name, owner_id")
    .eq("id", serverId)
    .is("deleted_at", null)
    .maybeSingle();

  if (fetchError || !server) {
    return jsonError("not_found", "Server not found", 404);
  }
  if (server.owner_id !== user.id) {
    return jsonError("forbidden", "Only the owner can delete this server", 403);
  }
  if (server.name !== parsed.data.confirm_name) {
    return jsonError("confirm_mismatch", "confirm_name must match the server name", 422);
  }

  const { error } = await supabase
    .from("servers")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", serverId);

  if (error) {
    return jsonError("delete_failed", error.message, 400);
  }

  return jsonNoContent();
}
