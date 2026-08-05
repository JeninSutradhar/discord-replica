import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { enrichMessages } from "@/features/messages/serialize";
import { Permission } from "@/lib/permissions/bits";
import type { ProfileRow } from "@/types/database";

type Ctx = { params: Promise<{ channelId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { channelId } = await context.params;

  const { data: canView } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.VIEW_CHANNEL,
  });
  if (!canView) return jsonError("forbidden", "Missing VIEW_CHANNEL", 403);

  const { data: rows, error } = await supabase
    .from("messages")
    .select("*")
    .eq("channel_id", channelId)
    .eq("pinned", true)
    .is("deleted_at", null)
    .order("pinned_at", { ascending: false });

  if (error) return jsonError("list_failed", error.message, 400);

  const authorIds = [
    ...new Set((rows ?? []).map((m) => m.author_id).filter((id): id is string => !!id)),
  ];
  const { data: profiles } = authorIds.length
    ? await supabase.from("profiles").select("*").in("id", authorIds)
    : { data: [] };
  const authors = new Map((profiles ?? []).map((p) => [p.id, p as ProfileRow]));
  return jsonOk(await enrichMessages(supabase, rows ?? [], user.id, authors));
}
