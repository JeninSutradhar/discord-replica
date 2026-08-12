"use client";

import { useQuery } from "@tanstack/react-query";

export type ServerMePerms = {
  server_id: string;
  is_owner: boolean;
  manage_channels: boolean;
  manage_server: boolean;
  manage_messages: boolean;
  create_instant_invite: boolean;
};

export function useServerPermissions(serverId: string | undefined | null) {
  return useQuery({
    queryKey: ["server-me", serverId],
    enabled: !!serverId,
    staleTime: 15_000,
    queryFn: async (): Promise<ServerMePerms> => {
      const res = await fetch(`/api/v1/servers/${serverId}/me`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to load permissions");
      return json.data as ServerMePerms;
    },
  });
}
