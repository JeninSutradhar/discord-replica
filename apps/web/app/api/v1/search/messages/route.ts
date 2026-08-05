import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";
import { toProfileDto } from "@/features/users/serialize";
import type { ProfileRow } from "@/types/database";

export async function GET(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  if (q.length < 1 || q.length > 128) {
    return jsonError("invalid", "q must be 1-128 characters", 400);
  }
  const serverId = url.searchParams.get("server_id");
  const channelId = url.searchParams.get("channel_id");
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 25) || 25, 1), 50);

  let channelIds: string[] = [];
  if (channelId) {
    const { data: canView } = await supabase.rpc("has_perm", {
      p_channel_id: channelId,
      p_bit: Permission.VIEW_CHANNEL,
    });
    if (!canView) return jsonError("forbidden", "Missing VIEW_CHANNEL", 403);
    channelIds = [channelId];
  } else if (serverId) {
    const { data: channels } = await supabase
      .from("channels")
      .select("id")
      .eq("server_id", serverId)
      .is("deleted_at", null);
    for (const c of channels ?? []) {
      const { data: canView } = await supabase.rpc("has_perm", {
        p_channel_id: c.id,
        p_bit: Permission.VIEW_CHANNEL,
      });
      if (canView) channelIds.push(c.id);
    }
  } else {
    const { data: memberships } = await supabase
      .from("server_members")
      .select("server_id");
    const serverIds = (memberships ?? []).map((m) => m.server_id);
    if (serverIds.length) {
      const { data: channels } = await supabase
        .from("channels")
        .select("id")
        .in("server_id", serverIds)
        .is("deleted_at", null);
      for (const c of channels ?? []) {
        const { data: canView } = await supabase.rpc("has_perm", {
          p_channel_id: c.id,
          p_bit: Permission.VIEW_CHANNEL,
        });
        if (canView) channelIds.push(c.id);
      }
    }
  }

  if (!channelIds.length) return jsonOk([]);

  // Prefer FTS; fall back to ilike if vector empty
  const { data: fts, error } = await supabase
    .from("messages")
    .select("id, channel_id, author_id, content, created_at")
    .in("channel_id", channelIds)
    .is("deleted_at", null)
    .textSearch("search_vector", q, { type: "websearch", config: "english" })
    .order("created_at", { ascending: false })
    .limit(limit);

  let rows = fts ?? [];
  if (error || !rows.length) {
    const { data: like } = await supabase
      .from("messages")
      .select("id, channel_id, author_id, content, created_at")
      .in("channel_id", channelIds)
      .is("deleted_at", null)
      .ilike("content", `%${q}%`)
      .order("created_at", { ascending: false })
      .limit(limit);
    rows = like ?? [];
  }

  const authorIds = [...new Set(rows.map((m) => m.author_id).filter(Boolean))] as string[];
  const { data: profiles } = authorIds.length
    ? await supabase.from("profiles").select("*").in("id", authorIds)
    : { data: [] };
  const authors = new Map((profiles ?? []).map((p) => [p.id, p as ProfileRow]));

  return jsonOk(
    rows.map((m) => ({
      id: m.id,
      channel_id: m.channel_id,
      content: m.content,
      timestamp: m.created_at,
      author: m.author_id ? toProfileDto(authors.get(m.author_id)!) : null,
    })),
  );
}
