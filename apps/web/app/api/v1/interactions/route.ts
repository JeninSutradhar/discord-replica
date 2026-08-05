import { jsonError, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as unknown as { from: (t: string) => any };

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as { server_id?: string; channel_id?: string; command?: string };
  if (!b.server_id || !b.channel_id || !b.command?.trim()) {
    return jsonError("validation_error", "server_id, channel_id, and command are required", 400);
  }

  const { data: isMember } = await supabase.rpc("is_server_member", {
    p_server_id: b.server_id,
  });
  if (!isMember) return jsonError("forbidden", "Not a member of this server", 403);

  const { data: canSend } = await supabase.rpc("has_perm", {
    p_channel_id: b.channel_id,
    p_bit: Permission.SEND_MESSAGES,
  });
  if (!canSend) return jsonError("forbidden", "Missing SEND_MESSAGES", 403);

  const { data: integrations } = await db
    .from("server_integrations")
    .select("application_id")
    .eq("server_id", b.server_id)
    .eq("enabled", true);

  const appIds = (integrations ?? []).map((i: { application_id: string }) => i.application_id);
  if (!appIds.length) return jsonError("not_found", "No integrations on this server", 404);

  const { data: cmd } = await db
    .from("application_commands")
    .select("name, description")
    .in("application_id", appIds)
    .eq("name", b.command.trim())
    .maybeSingle();

  if (!cmd) return jsonError("not_found", "Command not found", 404);

  const { data, error } = await supabase
    .from("messages")
    .insert({
      channel_id: b.channel_id,
      author_id: user.id,
      content: `🤖 /${cmd.name}: pong`,
      type: "default",
    })
    .select("*")
    .single();

  if (error || !data) return jsonError("interact_failed", error?.message ?? "Failed", 400);
  return jsonOk(data, 201);
}
