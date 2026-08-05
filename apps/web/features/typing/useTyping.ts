"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useDiscordApp } from "@/lib/discord-app-context";

type TypingPayload = {
  user_id: string;
  display_name: string;
  stop?: boolean;
};

/** How long a remote typing pulse stays visible without refresh. */
const TYPING_TTL_MS = 8000;
/** Min gap between outgoing typing pulses while keys are pressed. */
const BROADCAST_THROTTLE_MS = 1500;

function formatTypingLabel(names: string[]): string | null {
  if (names.length === 0) return null;
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  if (names.length === 3) {
    return `${names[0]}, ${names[1]}, and ${names[2]} are typing…`;
  }
  return "Several people are typing…";
}

/**
 * Realtime typing via Supabase Broadcast (no DB).
 * Topic: `typing:{channelId}` (guild channels or DM ids).
 */
export function useTyping(channelId: string | undefined) {
  const { me } = useDiscordApp();
  const [typers, setTypers] = useState<Map<string, { name: string; until: number }>>(
    () => new Map(),
  );
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(
    null,
  );
  const subscribedRef = useRef(false);
  const lastSent = useRef(0);
  const typingActive = useRef(false);

  useEffect(() => {
    if (!channelId) return;
    subscribedRef.current = false;
    setTypers(new Map());

    const supabase = createClient();
    const ch = supabase.channel(`typing:${channelId}`, {
      config: { broadcast: { ack: false, self: false } },
    });

    ch.on("broadcast", { event: "typing" }, ({ payload }) => {
      const p = payload as TypingPayload;
      if (!p?.user_id || p.user_id === me?.id) return;

      setTypers((prev) => {
        const next = new Map(prev);
        if (p.stop) {
          next.delete(p.user_id);
          return next;
        }
        next.set(p.user_id, {
          name: p.display_name || "Someone",
          until: Date.now() + TYPING_TTL_MS,
        });
        return next;
      });
    });

    ch.subscribe((status) => {
      subscribedRef.current = status === "SUBSCRIBED";
    });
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
    }, 500);

    return () => {
      window.clearInterval(tick);
      subscribedRef.current = false;
      void supabase.removeChannel(ch);
      channelRef.current = null;
    };
  }, [channelId, me?.id]);

  const sendPulse = useCallback(
    (stop: boolean) => {
      if (!channelId || !me || !channelRef.current || !subscribedRef.current) return;
      void channelRef.current.send({
        type: "broadcast",
        event: "typing",
        payload: {
          user_id: me.id,
          display_name: me.name,
          stop,
        } satisfies TypingPayload,
      });
    },
    [channelId, me],
  );

  const notifyTyping = useCallback(() => {
    if (!channelId || !me) return;
    const now = Date.now();
    typingActive.current = true;
    if (now - lastSent.current < BROADCAST_THROTTLE_MS) return;
    lastSent.current = now;
    sendPulse(false);
  }, [channelId, me, sendPulse]);

  const stopTyping = useCallback(() => {
    if (!typingActive.current) return;
    typingActive.current = false;
    lastSent.current = 0;
    sendPulse(true);
  }, [sendPulse]);

  const labels = [...typers.values()].map((t) => t.name);
  const typingLabel = formatTypingLabel(labels);

  return { typingLabel, typers: labels, notifyTyping, stopTyping };
}
