"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useDiscordApp } from "@/lib/discord-app-context";

type TypingPayload = {
  user_id: string;
  display_name: string;
};

const TYPING_TTL_MS = 4000;
const BROADCAST_THROTTLE_MS = 2000;

export function useTyping(channelId: string | undefined) {
  const { me } = useDiscordApp();
  const [typers, setTypers] = useState<Map<string, { name: string; until: number }>>(
    () => new Map(),
  );
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(
    null,
  );
  const lastSent = useRef(0);

  useEffect(() => {
    if (!channelId) return;
    const supabase = createClient();
    const ch = supabase.channel(`typing:${channelId}`, {
      config: { broadcast: { self: false } },
    });

    ch.on("broadcast", { event: "typing" }, ({ payload }) => {
      const p = payload as TypingPayload;
      if (!p?.user_id || p.user_id === me?.id) return;
      setTypers((prev) => {
        const next = new Map(prev);
        next.set(p.user_id, { name: p.display_name || "Someone", until: Date.now() + TYPING_TTL_MS });
        return next;
      });
    });

    ch.subscribe();
    channelRef.current = ch;

    const tick = window.setInterval(() => {
      const now = Date.now();
      setTypers((prev) => {
        let changed = false;
        const next = new Map(prev);
        for (const [id, v] of next) {
          if (v.until <= now) {
            next.delete(id);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1000);

    return () => {
      window.clearInterval(tick);
      void supabase.removeChannel(ch);
      channelRef.current = null;
    };
  }, [channelId, me?.id]);

  const notifyTyping = useCallback(() => {
    if (!channelId || !me || !channelRef.current) return;
    const now = Date.now();
    if (now - lastSent.current < BROADCAST_THROTTLE_MS) return;
    lastSent.current = now;
    void channelRef.current.send({
      type: "broadcast",
      event: "typing",
      payload: { user_id: me.id, display_name: me.name } satisfies TypingPayload,
    });
  }, [channelId, me]);

  const labels = [...typers.values()].map((t) => t.name);
  let typingLabel: string | null = null;
  if (labels.length === 1) typingLabel = `${labels[0]} is typing…`;
  else if (labels.length === 2) typingLabel = `${labels[0]} and ${labels[1]} are typing…`;
  else if (labels.length > 2) typingLabel = `Several people are typing…`;

  return { typingLabel, notifyTyping };
}
