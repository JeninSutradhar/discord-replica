import { serverIconPublicUrl } from "@/features/uploads/urls";
import type { Tables } from "@/types/database";

type ServerRow = Pick<
  Tables<"servers">,
  | "id"
  | "name"
  | "description"
  | "icon_path"
  | "owner_id"
  | "features"
  | "premium_tier"
  | "verification_level"
  | "approximate_member_count"
  | "system_channel_id"
  | "is_discoverable"
>;
type ChannelRow = Tables<"channels">;

export type ServerDto = {
  id: string;
  name: string;
  description: string | null;
  icon_url: string | null;
  owner_id: string;
  features: string[];
  premium_tier: number;
  verification_level: number;
  approximate_member_count: number;
  system_channel_id: string | null;
  is_discoverable: boolean;
  joined_at?: string;
};

export type ChannelDto = {
  id: string;
  server_id: string | null;
  type: ChannelRow["type"];
  name: string | null;
  topic: string | null;
  position: number;
  parent_id: string | null;
  nsfw: boolean;
  rate_limit_per_user: number;
  bitrate: number | null;
  user_limit: number | null;
};

export function toServerDto(row: ServerRow, joinedAt?: string): ServerDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    icon_url: serverIconPublicUrl(row.icon_path),
    owner_id: row.owner_id,
    features: row.features,
    premium_tier: row.premium_tier,
    verification_level: row.verification_level,
    approximate_member_count: row.approximate_member_count,
    system_channel_id: row.system_channel_id,
    is_discoverable: row.is_discoverable,
    ...(joinedAt !== undefined ? { joined_at: joinedAt } : {}),
  };
}

export function toChannelDto(row: ChannelRow): ChannelDto {
  return {
    id: row.id,
    server_id: row.server_id,
    type: row.type,
    name: row.name,
    topic: row.topic,
    position: row.position,
    parent_id: row.parent_id,
    nsfw: row.nsfw,
    rate_limit_per_user: row.rate_limit_per_user,
    bitrate: row.bitrate,
    user_limit: row.user_limit,
  };
}
