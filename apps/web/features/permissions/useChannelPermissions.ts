"use client";

import { useQuery } from "@tanstack/react-query";

export type ChannelMePerms = {
  channel_id: string;
  permissions: string;
  view_channel: boolean;
  send_messages: boolean;
  manage_messages: boolean;
  manage_channels: boolean;
  create_public_threads: boolean;
  add_reactions: boolean;
  manage_roles: boolean;
};

export function useChannelPermissions(channelId: string | undefined) {
  return useQuery({
    queryKey: ["channel-me", channelId],
    enabled: !!channelId,
    staleTime: 15_000,
    queryFn: async (): Promise<ChannelMePerms> => {
      const res = await fetch(`/api/v1/channels/${channelId}/me`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to load permissions");
      return json.data as ChannelMePerms;
    },
  });
}
