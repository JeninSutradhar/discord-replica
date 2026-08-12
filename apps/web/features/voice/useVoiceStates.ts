"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { upsertUsers } from "@/lib/discord-data";
import { resolveAvatarUrl } from "@/features/uploads/avatar";

export type VoiceStateRow = {
  server_id: string;
  channel_id: string;
  user_id: string;
  self_mute: boolean;
  self_deaf: boolean;
  mute: boolean;
  deaf: boolean;
  user: {
    id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
    status: string;
  } | null;
};

export function useVoiceStates(serverId: string | undefined) {
  const [states, setStates] = useState<VoiceStateRow[]>([]);

  const load = useCallback(async () => {
    if (!serverId) {
      setStates([]);
      return;
    }
    const res = await fetch(`/api/v1/servers/${serverId}/voice-states`);
    if (!res.ok) return;
    const json = await res.json();
    const rows = (json.data as VoiceStateRow[]) ?? [];
    upsertUsers(
      rows
        .filter((r) => r.user)
        .map((r) => ({
          id: r.user!.id,
          name: r.user!.display_name ?? r.user!.username,
          avatar: resolveAvatarUrl(r.user!.avatar_url, r.user!.username),
          status:
            r.user!.status === "invisible"
              ? ("offline" as const)
              : (r.user!.status as "online" | "idle" | "dnd" | "offline"),
        })),
    );
    setStates(rows);
  }, [serverId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!serverId) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`voice_states:${serverId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "voice_states",
          filter: `server_id=eq.${serverId}`,
        },
        () => {
          void load();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [serverId, load]);

  return states;
}
