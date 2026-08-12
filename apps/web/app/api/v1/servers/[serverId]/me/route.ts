import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { serverId } = await context.params;

  const { data: isMember } = await supabase.rpc("is_server_member", {
    p_server_id: serverId,
  });
  if (!isMember) {
    return jsonError("forbidden", "Not a member of this server", 403);
  }

  const { data: server } = await supabase
    .from("servers")
    .select("owner_id")
    .eq("id", serverId)
    .maybeSingle();

  const isOwner = server?.owner_id === user.id;

  const check = async (bit: number) => {
    if (isOwner) return true;
    const { data } = await supabase.rpc("has_server_perm", {
      p_server_id: serverId,
      p_bit: bit,
    });
    return Boolean(data);
  };

  return jsonOk({
    server_id: serverId,
    is_owner: isOwner,
    manage_channels: await check(Permission.MANAGE_CHANNELS),
    manage_server: await check(Permission.MANAGE_SERVER),
    manage_messages: await check(Permission.MANAGE_MESSAGES),
    create_instant_invite: await check(Permission.CREATE_INSTANT_INVITE),
  });
}
