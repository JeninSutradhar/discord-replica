import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ channelId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { channelId } = await context.params;

  const { data: perms, error } = await supabase.rpc("channel_permissions", {
    p_channel_id: channelId,
  });

  if (error) return jsonError("fetch_failed", error.message, 400);

  const bits = Number(perms ?? 0);
  const admin = bits === -1;

  const has = (bit: number) => admin || (bits & (1 << bit)) !== 0;

  return jsonOk({
    channel_id: channelId,
    permissions: String(bits),
    view_channel: has(Permission.VIEW_CHANNEL),
    send_messages: has(Permission.SEND_MESSAGES),
    manage_messages: has(Permission.MANAGE_MESSAGES),
    manage_channels: has(Permission.MANAGE_CHANNELS),
    create_public_threads: has(Permission.CREATE_PUBLIC_THREADS),
    add_reactions: has(Permission.ADD_REACTIONS),
    manage_roles: has(Permission.MANAGE_ROLES),
  });
}
