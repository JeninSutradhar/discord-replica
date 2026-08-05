import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { createGroupDmSchema } from "@/lib/validators/dms";
import { toDmChannelDto } from "@/features/dms/serialize";
import type { ProfileRow, Tables } from "@/types/database";

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = createGroupDmSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: dmId, error } = await supabase.rpc("create_group_dm", {
    p_recipient_ids: parsed.data.recipient_ids,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("blocked")) return jsonError("forbidden", "Blocked", 403);
    if (msg.includes("not found")) return jsonError("not_found", error.message, 404);
    return jsonError("create_failed", error.message, 400);
  }

  const { data: channel } = await supabase
    .from("dm_channels")
    .select("*")
    .eq("id", dmId as string)
    .single();

  const { data: parts } = await supabase
    .from("dm_participants")
    .select("user_id")
    .eq("dm_channel_id", dmId as string);
  const ids = (parts ?? []).map((p) => p.user_id).filter((id) => id !== user.id);
  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);

  return jsonOk(
    toDmChannelDto(channel as Tables<"dm_channels">, (profiles ?? []) as ProfileRow[], null),
    201,
  );
}
