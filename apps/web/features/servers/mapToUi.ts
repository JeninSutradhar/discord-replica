import type { Channel, ChannelGroup, Server } from "@/lib/discord-data";
import type { ChannelDto } from "@/features/servers/serialize";
import type { ServerDto } from "@/features/servers/serialize";
import type { MemberDto } from "@/features/servers/members";

function channelKind(type: string): Channel["kind"] {
  if (type === "guild_voice" || type === "guild_stage") return "voice";
  if (type === "guild_announcement") return "announcement";
  if (type === "guild_forum") return "forum";
  return "text";
}

function shortName(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0]![0]! + parts[1]![0]!).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function channelsToGroups(channels: ChannelDto[]): ChannelGroup[] {
  const categories = channels
    .filter((c) => c.type === "guild_category")
    .sort((a, b) => a.position - b.position);

  const byParent = new Map<string | null, ChannelDto[]>();
  for (const c of channels) {
    if (c.type === "guild_category") continue;
    const key = c.parent_id;
    const list = byParent.get(key) ?? [];
    list.push(c);
    byParent.set(key, list);
  }

  const toUi = (c: ChannelDto): Channel => ({
    id: c.id,
    name: c.name ?? "channel",
    kind: channelKind(c.type),
    topic: c.topic ?? undefined,
  });

  if (!categories.length) {
    const flat = (byParent.get(null) ?? [])
      .sort((a, b) => a.position - b.position)
      .map(toUi);
    if (!flat.length) return [];
    return [
      { id: "text", name: "Text Channels", channels: flat.filter((c) => c.kind !== "voice") },
      { id: "voice", name: "Voice Channels", channels: flat.filter((c) => c.kind === "voice") },
    ].filter((g) => g.channels.length > 0);
  }

  const groups: ChannelGroup[] = categories.map((cat) => ({
    id: cat.id,
    name: cat.name ?? "Category",
    channels: (byParent.get(cat.id) ?? [])
      .sort((a, b) => a.position - b.position)
      .map(toUi),
  }));

  const orphans = (byParent.get(null) ?? [])
    .sort((a, b) => a.position - b.position)
    .map(toUi);
  if (orphans.length) {
    groups.unshift({ id: "uncategorized", name: "Text Channels", channels: orphans });
  }
  return groups;
}

export function membersToGroups(members: MemberDto[]): Server["memberGroups"] {
  const online: string[] = [];
  const offline: string[] = [];
  for (const m of members) {
    if (m.user.status === "invisible") {
      offline.push(m.user.id);
    } else {
      online.push(m.user.id);
    }
  }
  const groups: Server["memberGroups"] = [];
  if (online.length) groups.push({ name: "Online", userIds: online });
  if (offline.length) groups.push({ name: "Offline", userIds: offline });
  if (!groups.length) groups.push({ name: "Members", userIds: [] });
  return groups;
}

export function toUiServer(server: ServerDto, channels: ChannelDto[] = []): Server {
  const boostTargets = [2, 7, 14];
  const tier = server.premium_tier ?? 0;
  const target = boostTargets[Math.min(tier, boostTargets.length - 1)] ?? 14;
  return {
    id: server.id,
    name: server.name,
    icon: server.icon_url ?? "",
    short: shortName(server.name),
    color: "#5865f2",
    memberCount: server.approximate_member_count,
    boostGoal: { current: tier, target },
    groups: channelsToGroups(channels),
    messages: {},
    memberGroups: [{ name: "Members", userIds: [] }],
  };
}
