/** Lovable UI view-model types (no mock seed). */
export type Status = "online" | "idle" | "dnd" | "offline";

export type User = {
  id: string;
  name: string;
  avatar: string;
  color?: string;
  status: Status;
  tag?: { label: string; kind: "bot" | "badge" };
  activity?: string;
  bio?: string;
  banner?: string;
  pronouns?: string;
  memberSince?: string;
};

export type Message = {
  id: string;
  authorId: string;
  time: string;
  content?: string;
  image?: string;
  embed?: { title: string; url?: string; description: string };
  reactions?: { emoji: string; count: number; me?: boolean }[];
  reply?: { authorId: string; text: string };
  dayDivider?: string;
  pinned?: boolean;
};

export type Channel = {
  id: string;
  name: string;
  kind: "text" | "announcement" | "voice" | "forum";
  emoji?: string;
  topic?: string;
  unread?: number;
  isNew?: boolean;
};

export type ChannelGroup = { id: string; name: string; channels: Channel[] };

export type Server = {
  id: string;
  name: string;
  icon: string;
  short: string;
  color: string;
  badge?: number;
  memberCount?: number;
  boostGoal?: { current: number; target: number };
  groups: ChannelGroup[];
  messages: Record<string, Message[]>;
  memberGroups: { name: string; userIds: string[] }[];
};

/** Runtime user directory populated from API profiles. */
const users: Record<string, User> = {};

export function upsertUser(user: User) {
  users[user.id] = user;
}

export function upsertUsers(list: User[]) {
  for (const u of list) upsertUser(u);
}

export function setMe(user: User) {
  users.me = { ...user, id: "me" };
  users[user.id] = user;
}

export function getUser(id: string): User {
  return (
    users[id] ?? {
      id,
      name: "Unknown",
      avatar: "",
      status: "offline",
    }
  );
}

export function getAllUsers(): Record<string, User> {
  return users;
}

/** DM list is loaded via useDmList — keep empty stubs for type compat only. */
export const dmList: { id: string; userId: string }[] = [];
export const dmMessages: Record<string, Message[]> = {};
