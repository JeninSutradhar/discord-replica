export type FriendEntry = {
  userId: string;
  activity?: string;
};

export const onlineFriends: FriendEntry[] = [
  { userId: "monarch", activity: "Shadow Monarch" },
  { userId: "dev", activity: "Visual Studio Code" },
  { userId: "lemon", activity: "Playing Valorant" },
  { userId: "whunder", activity: "Listening to Spotify" },
  { userId: "steph", activity: "professional larper" },
  { userId: "adhil", activity: "Zed" },
];

export const allFriends: FriendEntry[] = [
  ...onlineFriends,
  { userId: "venki" },
  { userId: "spookie" },
  { userId: "awo" },
  { userId: "praveen", activity: "MERN & LAMP Mentor" },
  { userId: "anish" },
  { userId: "aditi" },
];

export const pendingIncoming = [
  { userId: "marek", since: "2 days ago" },
  { userId: "alexander", since: "1 week ago" },
];

export const pendingOutgoing = [{ userId: "abhijeet", since: "Yesterday" }];

export const blockedUsers = [{ userId: "deleted" }];
