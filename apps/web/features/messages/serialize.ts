import { toProfileDto, type ProfileDto } from "@/features/users/serialize";
import { createAdminClient } from "@/lib/supabase/admin";
import type { MessageRow, ProfileRow, Tables } from "@/types/database";
import type { createClient } from "@/lib/supabase/server";

export type AttachmentDto = {
  id: string;
  filename: string;
  content_type: string;
  size: number;
  width: number | null;
  height: number | null;
  url: string | null;
  media_object_id: string;
};

export type ReactionDto = {
  emoji: string;
  count: number;
  me: boolean;
};

export type MessageDto = {
  id: string;
  channel_id: string;
  author: ProfileDto | null;
  type: MessageRow["type"];
  content: string;
  timestamp: string;
  edited_timestamp: string | null;
  tts: boolean;
  mention_everyone: boolean;
  mentions: [];
  mention_roles: [];
  attachments: AttachmentDto[];
  embeds: [];
  reactions: ReactionDto[];
  pinned: boolean;
  message_reference: { message_id: string } | null;
  flags: number;
  nonce?: string;
};

type ReplySnippet = {
  id: string;
  content: string;
  author_id: string | null;
};

type Supabase = Awaited<ReturnType<typeof createClient>>;

export function toMessageDto(
  row: MessageRow,
  author: ProfileRow | null,
  reply?: ReplySnippet | null,
  extras?: { attachments?: AttachmentDto[]; reactions?: ReactionDto[] },
): MessageDto {
  return {
    id: row.id,
    channel_id: row.channel_id,
    author: author ? toProfileDto(author) : null,
    type: row.type,
    content: row.content,
    timestamp: row.created_at,
    edited_timestamp: row.edited_at,
    tts: row.tts,
    mention_everyone: row.mention_everyone,
    mentions: [],
    mention_roles: [],
    attachments: extras?.attachments ?? [],
    embeds: [],
    reactions: extras?.reactions ?? [],
    pinned: row.pinned,
    message_reference: row.reply_to_id
      ? { message_id: row.reply_to_id }
      : null,
    flags: row.flags,
  };
}

async function signedAttachmentUrls(
  mediaById: Map<string, Tables<"media_objects">>,
): Promise<Map<string, string | null>> {
  const out = new Map<string, string | null>();
  if (!mediaById.size) return out;
  const admin = createAdminClient();
  await Promise.all(
    [...mediaById.entries()].map(async ([id, media]) => {
      const { data } = await admin.storage.from(media.bucket).createSignedUrl(media.path, 3600);
      out.set(id, data?.signedUrl ?? null);
    }),
  );
  return out;
}

export async function enrichMessages(
  supabase: Supabase,
  messages: MessageRow[],
  meId: string,
  authors: Map<string, ProfileRow>,
): Promise<MessageDto[]> {
  if (!messages.length) return [];
  const ids = messages.map((m) => m.id);

  const [{ data: atts }, { data: reacts }] = await Promise.all([
    supabase.from("message_attachments").select("*").in("message_id", ids),
    supabase.from("message_reactions").select("*").in("message_id", ids),
  ]);

  const mediaIds = [...new Set((atts ?? []).map((a) => a.media_object_id))];
  const mediaById = new Map<string, Tables<"media_objects">>();
  if (mediaIds.length) {
    const { data: media } = await supabase.from("media_objects").select("*").in("id", mediaIds);
    for (const m of media ?? []) mediaById.set(m.id, m);
  }
  const urlByMedia = await signedAttachmentUrls(mediaById);

  const attsByMsg = new Map<string, AttachmentDto[]>();
  for (const a of atts ?? []) {
    const list = attsByMsg.get(a.message_id) ?? [];
    list.push({
      id: a.id,
      filename: a.filename,
      content_type: a.content_type,
      size: a.size_bytes,
      width: a.width,
      height: a.height,
      url: urlByMedia.get(a.media_object_id) ?? null,
      media_object_id: a.media_object_id,
    });
    attsByMsg.set(a.message_id, list);
  }

  const reactAgg = new Map<string, Map<string, { count: number; me: boolean }>>();
  for (const r of reacts ?? []) {
    const byEmoji = reactAgg.get(r.message_id) ?? new Map();
    const cur = byEmoji.get(r.emoji_name) ?? { count: 0, me: false };
    cur.count += 1;
    if (r.user_id === meId) cur.me = true;
    byEmoji.set(r.emoji_name, cur);
    reactAgg.set(r.message_id, byEmoji);
  }

  return messages.map((m) => {
    const reactions: ReactionDto[] = [...(reactAgg.get(m.id)?.entries() ?? [])].map(
      ([emoji, v]) => ({ emoji, count: v.count, me: v.me }),
    );
    return toMessageDto(
      m,
      m.author_id ? authors.get(m.author_id) ?? null : null,
      null,
      { attachments: attsByMsg.get(m.id) ?? [], reactions },
    );
  });
}

export type { ReplySnippet };
export type ChannelReadStateRow = Tables<"channel_read_states">;
