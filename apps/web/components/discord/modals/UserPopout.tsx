"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Smile, UserRoundCheck, UserRoundPlus } from "lucide-react";
import { useDiscordApp } from "@/lib/discord-app-context";
import { openOrCreateDm } from "@/features/friends/useFriends";
import { resolveAvatarUrl } from "@/features/uploads/avatar";
import type { ProfileDto } from "@/features/users/serialize";
import { Avatar } from "../primitives";

type PopoutData = {
  profile: ProfileDto;
  friendship: { is_friend: boolean; status: string | null };
  mutual_servers: { id: string; name: string; icon_url: string | null }[];
  widgets: { id: string; title: string; type: string }[];
};

export function UserPopout({
  userId,
  anchor,
  onClose,
  onViewFull,
}: {
  userId: string;
  anchor: { x: number; y: number };
  onClose: () => void;
  onViewFull: () => void;
}) {
  const { me } = useDiscordApp();
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: anchor.x, top: anchor.y });
  const [data, setData] = useState<PopoutData | null>(null);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [friendBusy, setFriendBusy] = useState(false);

  const isMe = userId === me?.id;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void fetch(`/api/v1/users/${userId}`)
      .then(async (r) => {
        const json = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(json.error?.message ?? "Failed");
        return json.data as PopoutData;
      })
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 12;
    let left = anchor.x;
    let top = anchor.y;
    if (left + rect.width > window.innerWidth - pad) {
      left = Math.max(pad, window.innerWidth - rect.width - pad);
    }
    if (top + rect.height > window.innerHeight - pad) {
      top = Math.max(pad, window.innerHeight - rect.height - pad);
    }
    setPos({ left, top });
  }, [anchor.x, anchor.y, data, loading]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onDown);
    };
  }, [onClose]);

  const profile = data?.profile;
  const displayName = profile?.display_name ?? "User";
  const username = profile?.username ?? "";
  const bannerColor = profile?.banner_color ?? profile?.accent_color ?? "#b5a27a";
  const avatarUrl = profile
    ? resolveAvatarUrl(profile.avatar_url, profile.username)
    : "";
  const status =
    profile?.status === "invisible"
      ? "offline"
      : ((profile?.status as "online" | "idle" | "dnd" | "offline") ?? "offline");
  const mutualCount = data?.mutual_servers.length ?? 0;
  const firstMutual = data?.mutual_servers[0];
  const gameWidget = data?.widgets.find(
    (w) => /game/i.test(w.title) || w.type === "games_collection",
  );

  const sendQuick = async () => {
    const text = draft.trim();
    if (!text || isMe) return;
    try {
      const dmId = await openOrCreateDm(userId);
      await fetch(`/api/v1/dms/${dmId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });
      setDraft("");
      onClose();
      router.push(`/channels/@me/${dmId}`);
    } catch {
      /* ignore */
    }
  };

  const addFriend = async () => {
    if (!username || friendBusy || isMe) return;
    setFriendBusy(true);
    await fetch("/api/v1/friends/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    });
    setFriendBusy(false);
    const res = await fetch(`/api/v1/users/${userId}`);
    const json = await res.json().catch(() => ({}));
    if (res.ok) setData(json.data);
  };

  return (
    <div className="fixed inset-0 z-[110]">
      <div
        ref={ref}
        className="absolute w-[300px] overflow-hidden rounded-[8px] bg-[#232428] shadow-2xl"
        style={{ left: pos.left, top: pos.top }}
      >
        <div
          className="relative h-[60px] bg-cover bg-center"
          style={{
            backgroundColor: bannerColor,
            backgroundImage: profile?.banner_url ? `url(${profile.banner_url})` : undefined,
          }}
        >
          <div className="absolute top-2 right-2 flex gap-1.5">
            {!isMe ? (
              <button
                type="button"
                disabled={friendBusy}
                onClick={() => void addFriend()}
                title={data?.friendship.is_friend ? "Friends" : "Add Friend"}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/55"
              >
                {data?.friendship.is_friend ? (
                  <UserRoundCheck className="h-4 w-4" />
                ) : (
                  <UserRoundPlus className="h-4 w-4" />
                )}
              </button>
            ) : null}
            <button
              type="button"
              onClick={onViewFull}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/55"
              title="More"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="px-3 pb-3">
          <div className="-mt-10 mb-2 w-fit rounded-full border-[6px] border-[#232428]">
            {loading ? (
              <div className="h-20 w-20 animate-pulse rounded-full bg-[#1e1f22]" />
            ) : (
              <Avatar src={avatarUrl} alt={displayName} size={80} status={status} ring="#232428" />
            )}
          </div>

          <h2 className="text-[20px] leading-6 font-bold text-dc-header">{displayName}</h2>
          <div className="mt-0.5 flex items-center gap-2">
            <p className="text-[14px] text-dc-muted">{username}</p>
          </div>

          <div className="mt-3 space-y-2 rounded-[8px] bg-[#111214] p-3">
            {mutualCount > 0 ? (
              <button
                type="button"
                onClick={onViewFull}
                className="flex w-full items-center gap-2 text-left text-[14px] text-dc-normal hover:underline"
              >
                <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-[6px] bg-dc-blurple text-[10px] font-bold text-white">
                  {firstMutual?.icon_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={firstMutual.icon_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    (firstMutual?.name.slice(0, 1) ?? "?").toUpperCase()
                  )}
                </span>
                {mutualCount} Mutual Server{mutualCount === 1 ? "" : "s"}
              </button>
            ) : null}

            {profile?.bio || profile?.custom_status ? (
              <p className="text-[14px] text-dc-normal">
                {profile?.custom_status || profile?.bio}
              </p>
            ) : null}

            {gameWidget ? (
              <div className="flex items-center justify-between rounded-[6px] bg-[#232428] px-2.5 py-2">
                <span className="text-[12px] font-semibold text-dc-muted">
                  {gameWidget.title || "Game Collection"}
                </span>
                <span className="text-[12px] text-dc-header">View</span>
              </div>
            ) : null}

            <button
              type="button"
              onClick={onViewFull}
              className="w-full text-left text-[12px] font-semibold text-dc-link hover:underline"
            >
              View Full Profile
            </button>
          </div>

          {!isMe ? (
            <div className="relative mt-3">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void sendQuick();
                  }
                }}
                placeholder={`Message @${username || displayName}`}
                className="h-11 w-full rounded-[8px] bg-[#111214] pr-10 pl-3 text-[14px] text-dc-normal outline-none placeholder:text-dc-muted"
              />
              <Smile className="pointer-events-none absolute top-1/2 right-3 h-5 w-5 -translate-y-1/2 text-dc-muted" />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
