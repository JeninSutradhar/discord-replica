"use client";

import { useQuery } from "@tanstack/react-query";
import { upsertUser } from "@/lib/discord-data";

export type DmListItem = {
  id: string;
  userId: string;
  name: string;
  avatar: string;
  activity?: string;
  isGroup?: boolean;
};

type DmChannelApi = {
  id: string;
  is_group?: boolean;
  name: string | null;
  recipients: {
    id: string;
    display_name: string;
    username: string;
    avatar_url: string | null;
    status: string;
    custom_status: string | null;
  }[];
  last_message_preview: string | null;
};

async function fetchDms(): Promise<DmListItem[]> {
  const res = await fetch("/api/v1/users/me/dms");
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error?.message ?? "Failed to load DMs");
  const list = (json.data as DmChannelApi[]) ?? [];
  return list.map((dm) => {
    for (const u of dm.recipients) {
      upsertUser({
        id: u.id,
        name: u.display_name,
        avatar: u.avatar_url ?? "",
        status: u.status === "invisible" ? "offline" : (u.status as "online"),
        activity: u.custom_status ?? undefined,
        tag: { label: u.username, kind: "badge" },
      });
    }
    const u = dm.recipients[0];
    const groupName =
      dm.name ||
      dm.recipients.map((r) => r.display_name).join(", ") ||
      "Group DM";
    return {
      id: dm.id,
      userId: u?.id ?? "unknown",
      name: dm.is_group ? groupName : (u?.display_name ?? "Unknown"),
      avatar: u?.avatar_url ?? "",
      activity: dm.last_message_preview ?? u?.custom_status ?? undefined,
      isGroup: !!dm.is_group,
    };
  });
}

export function useDmList() {
  return useQuery({
    queryKey: ["dms"],
    queryFn: fetchDms,
  });
}
