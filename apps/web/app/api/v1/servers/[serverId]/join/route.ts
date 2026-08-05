import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

type Ctx = { params: Promise<{ serverId: string }> };

type JoinResult = {
  server_id: string;
  channel_id: string | null;
  already_member?: boolean;
};

export async function POST(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { serverId } = await context.params;

  const { data, error } = await supabase.rpc("join_discoverable_server", {
    p_server_id: serverId,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("not found")) return jsonError("not_found", "Server not found", 404);
    if (msg.includes("not discoverable")) {
      return jsonError("forbidden", "Server is not open to join from Discover", 403);
    }
    if (msg.includes("banned")) {
      return jsonError("forbidden", "You are banned from this server", 403);
    }
    return jsonError("join_failed", error.message, 400);
  }

  const result = data as JoinResult | null;
  if (!result?.server_id) {
    return jsonError("join_failed", "Unexpected join response", 500);
  }

  return jsonOk({
    server_id: result.server_id,
    channel_id: result.channel_id,
    already_member: result.already_member ?? false,
  });
}
