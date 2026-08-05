import { toProfileDto, type ProfileDto } from "@/features/users/serialize";
import type { DmMessageRow, ProfileRow, Tables } from "@/types/database";

export type DmChannelDto = {
  id: string;
  is_group: boolean;
  name: string | null;
  recipients: ProfileDto[];
  last_message_id: string | null;
  last_message_preview: string | null;
  created_at: string;
};

export type DmMessageDto = {
  id: string;
  dm_channel_id: string;
  author: ProfileDto | null;
  type: DmMessageRow["type"];
  content: string;
  timestamp: string;
  edited_timestamp: string | null;
  message_reference: { message_id: string } | null;
  flags: number;
};

export function toDmMessageDto(
  row: DmMessageRow,
  author: ProfileRow | null,
): DmMessageDto {
  return {
    id: row.id,
    dm_channel_id: row.dm_channel_id,
    author: author ? toProfileDto(author) : null,
    type: row.type,
    content: row.content ?? "",
    timestamp: row.created_at,
    edited_timestamp: row.edited_at,
    message_reference: row.reply_to_id ? { message_id: row.reply_to_id } : null,
    flags: row.flags,
  };
}

export function toDmChannelDto(
  channel: Tables<"dm_channels">,
  recipients: ProfileRow[],
  lastPreview: string | null,
): DmChannelDto {
  return {
    id: channel.id,
    is_group: channel.is_group,
    name: channel.name,
    recipients: recipients.map(toProfileDto),
    last_message_id: channel.last_message_id,
    last_message_preview: lastPreview,
    created_at: channel.created_at,
  };
}
