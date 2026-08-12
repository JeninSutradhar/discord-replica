import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { enrichMessages, toMessageDto } from "@/features/messages/serialize";
import { Permission } from "@/lib/permissions/bits";
import { createMessageSchema } from "@/lib/validators/messages";
import type { ProfileRow } from "@/types/database";
import type { createClient } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ channelId: string }> };
type Supabase = Awaited<ReturnType<typeof createClient>>;

async function loadAuthors(supabase: Supabase, ids: string[]) {
  if (!ids.length) return new Map<string, ProfileRow>();
  const { data } = await supabase.from("profiles").select("*").in("id", ids);
  return new Map((data ?? []).map((p) => [p.id, p as ProfileRow]));
}

export async function GET(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { channelId } = await context.params;

  const { data: canView } = await supabase.rpc("has_perm", {
    p_channel_id: channelId,
    p_bit: Permission.VIEW_CHANNEL,
  });
  if (!canView) {
    return jsonError("forbidden", "Missing VIEW_CHANNEL", 403);
  }

  const url = new URL(request.url);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 50) || 50, 1), 100);
  const before = url.searchParams.get("before");
  const after = url.searchParams.get("after");

  let q = supabase
    .from("messages")
    .select("*")
    .eq("channel_id", channelId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);

  if (before) {
    const { data: cursor } = await supabase
      .from("messages")
      .select("id, created_at")
      .eq("id", before)
      .maybeSingle();
    if (cursor) {
      q = q.lt("created_at", cursor.created_at);
    }
  }
  if (after) {
    const { data: cursor } = await supabase
      .from("messages")
      .select("id, created_at")
      .eq("id", after)
      .maybeSingle();
    if (cursor) {
      q = q.gt("created_at", cursor.created_at);
    }
  }

  const { data: rows, error } = await q;
  if (error) {
    return jsonError("list_failed", error.message, 400);
  }

  const messages = [...(rows ?? [])].reverse();
  const authorIds = [
    ...new Set(messages.map((m) => m.author_id).filter((id): id is string => !!id)),
  ];
  const authors = await loadAuthors(supabase, authorIds);
  const dtos = await enrichMessages(supabase, messages, user.id, authors);
  return jsonOk(dtos);
}

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { channelId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const parsed = createMessageSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  const [{ data: canSend }, { data: channelMeta }] = await Promise.all([
    supabase.rpc("has_perm", {
      p_channel_id: channelId,
      p_bit: Permission.SEND_MESSAGES,
    }),
    supabase.from("channels").select("server_id").eq("id", channelId).maybeSingle(),
  ]);

  if (!canSend) {
    return jsonError("forbidden", "Missing SEND_MESSAGES", 403);
  }

  if (channelMeta?.server_id) {
    const [{ data: timedOut }, rulesRes] = await Promise.all([
      supabase.rpc("is_member_timed_out", {
        p_server_id: channelMeta.server_id,
      }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (supabase as unknown as { from: (t: string) => any })
        .from("automod_rules")
        .select("id, trigger_metadata, actions")
        .eq("server_id", channelMeta.server_id)
        .eq("enabled", true),
    ]);

    if (timedOut) {
      return jsonError("forbidden", "You are timed out in this server", 403);
    }

    const rules = rulesRes.data ?? [];
    const contentLower = parsed.data.content.trim().toLowerCase();
    for (const rule of rules) {
      const meta = rule.trigger_metadata as { keyword_filter?: unknown } | null;
      const keywords = Array.isArray(meta?.keyword_filter) ? meta.keyword_filter : [];
      for (const kw of keywords) {
        if (typeof kw !== "string" || !kw) continue;
        if (contentLower.includes(kw.toLowerCase())) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (supabase as unknown as { from: (t: string) => any })
            .from("automod_actions_log")
            .insert({
              rule_id: rule.id,
              server_id: channelMeta.server_id,
              user_id: user.id,
              channel_id: channelId,
              action: { type: "block_message", matched: kw },
            });
          return jsonError("automod_blocked", "Message blocked by AutoMod", 400);
        }
      }
    }
  }

  if (parsed.data.reply_to_id) {
    const { data: parent } = await supabase
      .from("messages")
      .select("id, channel_id")
      .eq("id", parsed.data.reply_to_id)
      .is("deleted_at", null)
      .maybeSingle();
    if (!parent || parent.channel_id !== channelId) {
      return jsonError("invalid_reply", "reply_to_id must be a message in this channel", 422);
    }
  }

  const mediaIds = parsed.data.attachment_media_ids;
  let mediaRows: {
    id: string;
    owner_id: string | null;
    purpose: string;
    status: string;
    content_type: string;
    size_bytes: number;
    path: string;
  }[] = [];

  if (mediaIds.length) {
    const { data: media, error: mediaErr } = await supabase
      .from("media_objects")
      .select("id, owner_id, purpose, status, content_type, size_bytes, path")
      .in("id", mediaIds);
    if (mediaErr) return jsonError("invalid_media", mediaErr.message, 400);
    mediaRows = media ?? [];
    if (mediaRows.length !== mediaIds.length) {
      return jsonError("invalid_media", "One or more media ids not found", 400);
    }
    for (const m of mediaRows) {
      if (m.owner_id !== user.id || m.purpose !== "attachment" || m.status !== "ready") {
        return jsonError("invalid_media", "Attachment media must be owned, ready, purpose=attachment", 400);
      }
    }
  }

  const { data, error } = await supabase
    .from("messages")
    .insert({
      channel_id: channelId,
      author_id: user.id,
      content: parsed.data.content.trim(),
      tts: parsed.data.tts,
      reply_to_id: parsed.data.reply_to_id ?? null,
      type: parsed.data.reply_to_id ? "reply" : "default",
      mention_everyone: /(?:^|\s)@(?:everyone|here)(?:\s|$)/.test(parsed.data.content),
    })
    .select("*")
    .single();

  if (error || !data) {
    const status = /permission|policy/i.test(error?.message ?? "") ? 403 : 400;
    return jsonError(status === 403 ? "forbidden" : "create_failed", error?.message ?? "Failed", status);
  }

  if (mediaRows.length) {
    const attachRows = mediaRows.map((m) => ({
      message_id: data.id,
      media_object_id: m.id,
      filename: m.path.split("/").pop() ?? "file",
      content_type: m.content_type,
      size_bytes: m.size_bytes,
    }));
    const { error: attErr } = await supabase.from("message_attachments").insert(attachRows);
    if (attErr) {
      await supabase.rpc("soft_delete_message", { p_message_id: data.id });
      return jsonError("attach_failed", attErr.message, 400);
    }
  }

  const { data: author } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  const hasAttachments = mediaRows.length > 0;
  let out = toMessageDto(data, author);
  if (hasAttachments) {
    const authors = new Map(author ? [[author.id, author as ProfileRow]] : []);
    const [dto] = await enrichMessages(supabase, [data], user.id, authors);
    if (dto) out = dto;
  }
  if (parsed.data.nonce) out.nonce = parsed.data.nonce;

  return jsonOk(out, 201);
}
