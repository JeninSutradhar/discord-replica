import { jsonError, jsonNoContent } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

type Ctx = { params: Promise<{ serverId: string }> };

export async function POST(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { serverId } = await context.params;

  const { data: server, error: serverError } = await supabase
    .from("servers")
    .select("id, owner_id")
    .eq("id", serverId)
    .is("deleted_at", null)
    .maybeSingle();

  if (serverError || !server) {
    return jsonError("not_found", "Server not found", 404);
  }

  if (server.owner_id === user.id) {
    return jsonError(
      "owner_must_transfer",
      "Owner must transfer ownership before leaving",
      422,
    );
  }

  const { data: member, error: memError } = await supabase
    .from("server_members")
    .select("user_id")
    .eq("server_id", serverId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (memError) {
    return jsonError("leave_failed", memError.message, 400);
  }
  if (!member) {
    return jsonError("not_found", "Not a member of this server", 404);
  }

  const { error: deleteError } = await supabase
    .from("server_members")
    .delete()
    .eq("server_id", serverId)
    .eq("user_id", user.id);

  if (deleteError) {
    return jsonError("leave_failed", deleteError.message, 400);
  }

  return jsonNoContent();
}
