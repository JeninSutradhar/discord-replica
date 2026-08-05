import { requireUser } from "@/features/servers/auth";
import { jsonError, jsonOk } from "@/lib/api";
import { Permission } from "@/lib/permissions/bits";

type RouteContext = { params: Promise<{ serverId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireUser();
  if (auth instanceof Response) {
    return auth;
  }

  const { serverId } = await context.params;
  const { supabase } = auth;

  const { data: hasPerm } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MANAGE_SERVER,
  });

  if (!hasPerm) {
    return jsonError("forbidden", "Missing MANAGE_SERVER permission", 403);
  }

  const { data, error } = await supabase
    .from("invites")
    .select(
      "id, code, channel_id, inviter_id, max_age, max_uses, uses, temporary, expires_at, created_at",
    )
    .eq("server_id", serverId)
    .order("created_at", { ascending: false });

  if (error) {
    return jsonError("fetch_failed", error.message, 500);
  }

  const invites = (data ?? []).map((invite) => ({
    ...invite,
    url: `/invite/${invite.code}`,
  }));

  return jsonOk(invites);
}
