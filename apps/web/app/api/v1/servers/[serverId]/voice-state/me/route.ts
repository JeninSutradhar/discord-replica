import { randomUUID } from "crypto";
import { jsonError, jsonNoContent, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string }> };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

export async function PUT(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const db = supabase as unknown as Db;
  const { serverId } = await context.params;

  const { data: isMember } = await supabase.rpc("is_server_member", { p_server_id: serverId });
  if (!isMember) return jsonError("forbidden", "Not a member of this server", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as {
    channel_id?: string | null;
    self_mute?: boolean;
    self_deaf?: boolean;
    self_video?: boolean;
    self_stream?: boolean;
    session_id?: string;
  };

  if (b.channel_id === undefined) {
    return jsonError("validation_error", "channel_id is required (string or null)", 400);
  }

  if (b.channel_id === null) {
    const { error } = await db
      .from("voice_states")
      .delete()
      .eq("server_id", serverId)
      .eq("user_id", user.id);
    if (error) return jsonError("disconnect_failed", error.message, 400);
    return jsonNoContent();
  }

  const { data: canConnect } = await supabase.rpc("has_perm", {
    p_channel_id: b.channel_id,
    p_bit: Permission.CONNECT,
  });
  if (!canConnect) return jsonError("forbidden", "Missing CONNECT", 403);

  const { data: channel } = await supabase
    .from("channels")
    .select("id, server_id")
    .eq("id", b.channel_id)
    .eq("server_id", serverId)
    .maybeSingle();
  if (!channel) return jsonError("not_found", "Voice channel not found", 404);

  const row = {
    server_id: serverId,
    channel_id: b.channel_id,
    user_id: user.id,
    session_id: b.session_id ?? randomUUID(),
    self_mute: b.self_mute ?? false,
    self_deaf: b.self_deaf ?? false,
    self_video: b.self_video ?? false,
    self_stream: b.self_stream ?? false,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await db
    .from("voice_states")
    .upsert(row, { onConflict: "server_id,user_id" })
    .select("*")
    .single();

  if (error || !data) return jsonError("upsert_failed", error?.message ?? "Failed", 400);
  return jsonOk(data);
}
