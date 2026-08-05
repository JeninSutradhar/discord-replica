import { toProfileDto, type ProfileDto } from "@/features/users/serialize";
import type { FriendshipRow, ProfileRow } from "@/types/database";

export type FriendshipDto = {
  id: string;
  status: FriendshipRow["status"];
  requested_by: string;
  user: ProfileDto;
  since: string;
  direction: "incoming" | "outgoing" | "mutual";
};

export type FriendListItemDto = {
  friendship_id: string;
  user: ProfileDto;
  activity: string | null;
  since: string;
  status: "online" | "all" | "pending" | "blocked";
  direction?: "incoming" | "outgoing";
};

export function otherUserId(row: FriendshipRow, me: string) {
  return row.user_a === me ? row.user_b : row.user_a;
}

export function toFriendshipDto(
  row: FriendshipRow,
  me: string,
  other: ProfileRow,
): FriendshipDto {
  const direction =
    row.status === "accepted"
      ? "mutual"
      : row.requested_by === me
        ? "outgoing"
        : "incoming";
  return {
    id: row.id,
    status: row.status,
    requested_by: row.requested_by,
    user: toProfileDto(other),
    since: row.created_at,
    direction,
  };
}
