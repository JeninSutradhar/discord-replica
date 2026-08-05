import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { createDmSchema } from "@/lib/validators/dms";
import { toDmChannelDto } from "@/features/dms/serialize";
import type { ProfileRow, Tables } from "@/types/database";

async function buildDmDto(
  supabase: Awaited<ReturnType<typeof import("@/lib/supabase/server").createClient>>,
  channel: Tables<"dm_channels">,
  me: string,
) {
  const { data: parts } = await supabase
    .from("dm_participants")
    .select("user_id")
    .eq("dm_channel_id", channel.id);
  const ids = (parts ?? []).map((p) => p.user_id).filter((id) => id !== me);
  const { data: profiles } = await supabase.from("profiles").select("*").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  let preview: string | null = null;
  if (channel.last_message_id) {
    const { data: msg } = await supabase
      .from("dm_messages")
      .select("content")
      .eq("id", channel.last_message_id)
      .maybeSingle();
    preview = msg?.content ?? null;
  }
  return toDmChannelDto(channel, (profiles ?? []) as ProfileRow[], preview);
}

export async function GET() {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;

  const { data: parts, error } = await supabase
    .from("dm_participants")
    .select("dm_channel_id")
    .eq("user_id", user.id)
    .eq("hidden", false);

  if (error) return jsonError("list_failed", error.message, 400);
  const ids = (parts ?? []).map((p) => p.dm_channel_id);
  if (!ids.length) return jsonOk([]);

  const { data: channels, error: chErr } = await supabase
    .from("dm_channels")
    .select("*")
    .in("id", ids)
    .order("created_at", { ascending: false });

  if (chErr) return jsonError("list_failed", chErr.message, 400);

  const result = [];
  for (const ch of channels ?? []) {
    result.push(await buildDmDto(supabase, ch, user.id));
  }
  return jsonOk(result);
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = createDmSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: dmId, error } = await supabase.rpc("create_dm", {
    p_recipient_id: parsed.data.recipient_id,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("blocked")) return jsonError("forbidden", "Blocked", 403);
    if (msg.includes("not found") || msg.includes("recipient")) {
      return jsonError("not_found", "User not found", 404);
    }
    if (msg.includes("invalid")) return jsonError("invalid", error.message, 400);
    return jsonError("create_failed", error.message, 400);
  }

  const { data: channel } = await supabase
    .from("dm_channels")
    .select("*")
    .eq("id", dmId as string)
    .single();

  if (!channel) return jsonError("create_failed", "DM created but not readable", 500);

  const { data: existed } = await supabase
    .from("dm_channel_pairs")
    .select("dm_channel_id")
    .eq("dm_channel_id", channel.id)
    .maybeSingle();

  const dto = await buildDmDto(supabase, channel, user.id);
  // 201 if brand new is hard to know; use 200 when pair existed before call is complex — return 200 always for idempotent
  return jsonOk(dto, existed ? 200 : 201);
}
