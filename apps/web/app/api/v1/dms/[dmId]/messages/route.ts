import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { toDmMessageDto } from "@/features/dms/serialize";
import { createDmMessageSchema } from "@/lib/validators/dms";
import type { ProfileRow } from "@/types/database";
import type { createClient } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ dmId: string }> };
type Supabase = Awaited<ReturnType<typeof createClient>>;

async function loadAuthors(supabase: Supabase, ids: string[]) {
  if (!ids.length) return new Map<string, ProfileRow>();
  const { data } = await supabase.from("profiles").select("*").in("id", ids);
  return new Map((data ?? []).map((p) => [p.id, p as ProfileRow]));
}

export async function GET(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { dmId } = await context.params;

  const { data: isPart } = await supabase.rpc("is_dm_participant", {
    p_dm_channel_id: dmId,
  });
  if (!isPart) return jsonError("forbidden", "Not a DM participant", 403);

  const url = new URL(request.url);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 50) || 50, 1), 100);
  const before = url.searchParams.get("before");

  let q = supabase
    .from("dm_messages")
    .select("*")
    .eq("dm_channel_id", dmId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);

  if (before) {
    const { data: cursor } = await supabase
      .from("dm_messages")
      .select("id, created_at")
      .eq("id", before)
      .maybeSingle();
    if (cursor) q = q.lt("created_at", cursor.created_at);
  }

  const { data: rows, error } = await q;
  if (error) return jsonError("list_failed", error.message, 400);

  const messages = [...(rows ?? [])].reverse();
  const authorIds = [...new Set(messages.map((m) => m.author_id))];
  const authors = await loadAuthors(supabase, authorIds);

  return jsonOk(messages.map((m) => toDmMessageDto(m, authors.get(m.author_id) ?? null)));
}

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { dmId } = await context.params;

  const { data: isPart } = await supabase.rpc("is_dm_participant", {
    p_dm_channel_id: dmId,
  });
  if (!isPart) return jsonError("forbidden", "Not a DM participant", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = createDmMessageSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: row, error } = await supabase
    .from("dm_messages")
    .insert({
      dm_channel_id: dmId,
      author_id: user.id,
      content: parsed.data.content.trim(),
      reply_to_id: parsed.data.reply_to_id ?? null,
    })
    .select("*")
    .single();

  if (error) return jsonError("create_failed", error.message, 400);

  const { data: author } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return jsonOk(toDmMessageDto(row, author as ProfileRow), 201);
}
