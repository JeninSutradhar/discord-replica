import type { Message } from "@/lib/discord-data";
import { upsertUser } from "@/lib/discord-data";
import type { MessageDto } from "@/features/messages/serialize";
import { resolveAvatarUrl } from "@/features/uploads/avatar";

function formatTime(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleString("en-US", {
      month: "numeric",
      day: "numeric",
      year: "2-digit",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function dayDividerLabel(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/** Map API messages → Lovable MessageList shape; mutates user registry for getUser(). */
export function toUiMessages(dtos: MessageDto[]): Message[] {
  const out: Message[] = [];
  let lastDay = "";

  for (const dto of dtos) {
    if (dto.author) {
      upsertUser({
        id: dto.author.id,
        name: dto.author.display_name,
        avatar: resolveAvatarUrl(
          dto.author.avatar_url,
          dto.author.username ?? dto.author.id,
        ),
        color: dto.author.accent_color ?? undefined,
        status:
          dto.author.status === "invisible" ? "offline" : (dto.author.status as "online"),
        bio: dto.author.bio ?? undefined,
      });
    }

    const day = dayDividerLabel(dto.timestamp);
    const row: Message = {
      id: dto.id,
      authorId: dto.author?.id ?? "unknown",
      time: formatTime(dto.timestamp),
      content: dto.content,
      pinned: dto.pinned,
    };

    if (day !== lastDay) {
      row.dayDivider = day;
      lastDay = day;
    }

    if (dto.message_reference?.message_id) {
      const parent = dtos.find((m) => m.id === dto.message_reference!.message_id);
      if (parent?.author) {
        row.reply = {
          authorId: parent.author.id,
          text: parent.content.slice(0, 120),
        };
      } else {
        row.reply = { authorId: "unknown", text: "Original message" };
      }
    }

    const imageAtt = dto.attachments.find((a) => a.content_type.startsWith("image/") && a.url);
    if (imageAtt?.url) row.image = imageAtt.url;

    if (dto.reactions.length) {
      row.reactions = dto.reactions.map((r) => ({
        emoji: r.emoji,
        count: r.count,
        me: r.me,
      }));
    }

    out.push(row);
  }

  return out;
}
