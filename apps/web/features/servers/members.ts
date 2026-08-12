import type { Tables } from "@/types/database";
import { avatarPublicUrl } from "@/features/uploads/urls";

type MemberRow = Tables<"server_members">;
type ProfileSnippet = Pick<
  Tables<"profiles">,
  "id" | "username" | "display_name" | "avatar_path" | "status"
>;

export type MemberDto = {
  user_id: string;
  nickname: string | null;
  joined_at: string;
  deaf: boolean;
  mute: boolean;
  pending: boolean;
  communication_disabled_until: string | null;
  roles: string[];
  user: {
    id: string;
    username: string | null;
    display_name: string;
    avatar_url: string | null;
    status: ProfileSnippet["status"];
  };
};

export function toMemberDto(
  row: MemberRow,
  profile: ProfileSnippet,
  roleIds: string[] = [],
): MemberDto {
  return {
    user_id: row.user_id,
    nickname: row.nickname,
    joined_at: row.joined_at,
    deaf: row.deaf,
    mute: row.mute,
    pending: row.pending,
    communication_disabled_until: row.communication_disabled_until,
    roles: roleIds,
    user: {
      id: profile.id,
      username: profile.username,
      display_name: profile.display_name,
      avatar_url: avatarPublicUrl(profile.avatar_path),
      status: profile.status,
    },
  };
}
