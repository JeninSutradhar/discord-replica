export type FriendEntry = {
  userId: string;
  activity?: string;
};

/** Empty until Phase 4 (friends/DMs). No mock seed. */
export const onlineFriends: FriendEntry[] = [];
export const allFriends: FriendEntry[] = [];
export const pendingIncoming: { userId: string; since: string }[] = [];
export const pendingOutgoing: { userId: string; since: string }[] = [];
export const blockedUsers: { userId: string }[] = [];
