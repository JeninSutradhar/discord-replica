import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { transferOwnershipSchema } from "@/lib/validators/roles";
import { AuditAction } from "@/features/roles/serialize";

type Ctx = { params: Promise<{ serverId: string }> };

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = transferOwnershipSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { error } = await supabase.rpc("transfer_ownership", {
    p_server_id: serverId,
    p_new_owner: parsed.data.user_id,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("only owner")) return jsonError("forbidden", error.message, 403);
    if (msg.includes("not found") || msg.includes("must be a member")) {
      return jsonError("not_found", error.message, 404);
    }
    return jsonError("transfer_failed", error.message, 400);
  }

  await supabase.rpc("append_audit_log", {
    p_server_id: serverId,
    p_action_type: AuditAction.OWNER_TRANSFER,
    p_target_type: "user",
    p_target_id: parsed.data.user_id,
  });

  const { data: server } = await supabase
    .from("servers")
    .select("id, owner_id, name")
    .eq("id", serverId)
    .maybeSingle();

  return jsonOk({ ok: true, owner_id: server?.owner_id ?? parsed.data.user_id });
}
