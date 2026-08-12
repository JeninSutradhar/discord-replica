"use client";

import { useEffect, useState } from "react";
import { getUser, type Server } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import { Avatar } from "./primitives";
import { MoreHorizontal, UserRoundPlus } from "lucide-react";
import { resolveAvatarUrl } from "@/features/uploads/avatar";
import type { ProfileDto } from "@/features/users/serialize";

export function MemberList({ server }: { server: Server }) {
  const { openProfile } = useDiscordApp();
  const hasAnyone = server.memberGroups.some((g) => g.userIds.length > 0);

  return (
    <aside className="dc-scroll hidden w-60 shrink-0 overflow-y-auto bg-dc-members pt-4 pb-5 lg:block">
      {!hasAnyone ? (
        <p className="px-4 py-6 text-[13px] text-dc-muted">No members to show.</p>
      ) : (
        server.memberGroups.map((g) => (
          <div key={g.name} className="mb-4">
            <h3 className="mb-1 px-2 text-[12px] leading-4 font-semibold tracking-[0.02em] text-dc-muted uppercase">
              {g.name} — {g.userIds.length}
            </h3>
            <div className="px-2">
              {g.userIds.map((id) => {
                const u = getUser(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => openProfile(id)}
                    className="flex h-[42px] w-full items-center gap-3 rounded-[4px] px-2 text-left transition-colors hover:bg-dc-modifier-hover"
                    style={{ opacity: u.status === "offline" ? 0.3 : 1 }}
                  >
                    <Avatar
                      src={u.avatar}
                      alt={u.name}
                      size={32}
                      status={u.status}
                      ring="var(--dc-members)"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1">
                        <span
                          className="truncate text-[16px] leading-5 font-medium"
                          style={{ color: u.color ?? "#949ba4" }}
                        >
                          {u.name}
                        </span>
                        {u.tag && (
                          <span
                            className="shrink-0 rounded-[3px] px-1 text-[10px] leading-[14px] font-bold text-white uppercase"
                            style={{
                              backgroundColor: u.tag.kind === "bot" ? "#5865f2" : "#3f4147",
                            }}
                          >
                            {u.tag.label}
                          </span>
                        )}
                      </span>
                      {u.activity && (
                        <span className="block truncate text-[12px] leading-4 text-dc-muted">
                          {u.activity}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))
      )}
    </aside>
  );
}

type PanelData = {
  profile: ProfileDto;
  mutual_servers: { id: string; name: string; icon_url: string | null }[];
};

export function ProfilePanel({
  userId,
  onViewFull,
}: {
  userId: string;
  onViewFull?: () => void;
}) {
  const [data, setData] = useState<PanelData | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/v1/users/${userId}`)
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled && j.data) setData(j.data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const fallback = getUser(userId);
  const u = data?.profile;
  const name = u?.display_name ?? fallback.name;
  const username = u?.username ?? fallback.tag?.label ?? "";
  const banner = u?.banner_url ?? fallback.banner;
  const bannerColor = u?.banner_color ?? u?.accent_color ?? fallback.color ?? "#5865f2";
  const avatar = u
    ? resolveAvatarUrl(u.avatar_url, u.username)
    : fallback.avatar;
  const status =
    u?.status === "invisible"
      ? "offline"
      : ((u?.status as "online" | "idle" | "dnd" | "offline") ?? fallback.status);
  const mutualCount = data?.mutual_servers.length ?? 0;
  const memberSince = u?.created_at
    ? new Date(u.created_at).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : fallback.memberSince;

  return (
    <aside className="dc-scroll hidden w-[340px] shrink-0 overflow-y-auto bg-dc-members p-4 xl:block">
      <div className="overflow-hidden rounded-[8px] bg-[#232428]">
        <div
          className="relative h-[60px] bg-cover bg-center"
          style={{
            backgroundColor: bannerColor,
            backgroundImage: banner ? `url(${banner})` : undefined,
          }}
        >
          <div className="absolute top-2 right-2 flex gap-1.5">
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white"
            >
              <UserRoundPlus className="h-4 w-4" strokeWidth={1.9} />
            </button>
            <button
              type="button"
              onClick={onViewFull}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white"
            >
              <MoreHorizontal className="h-4 w-4" strokeWidth={1.9} />
            </button>
          </div>
        </div>
        <div className="px-3 pb-3">
          <div className="mb-2 -mt-10 w-fit rounded-full border-[6px] border-[#232428]">
            <Avatar src={avatar} alt={name} size={80} status={status} ring="#232428" />
          </div>
          <h2 className="text-[20px] leading-6 font-bold text-dc-header">{name}</h2>
          {username ? (
            <p className="mt-0.5 text-[14px] leading-[18px] text-dc-muted">{username}</p>
          ) : null}

          <div className="mt-3 space-y-2 rounded-[8px] bg-[#111214] p-3">
            {mutualCount > 0 ? (
              <p className="text-[14px] text-dc-normal">
                {mutualCount} Mutual Server{mutualCount === 1 ? "" : "s"}
              </p>
            ) : null}
            {u?.custom_status || u?.bio || fallback.bio || fallback.activity ? (
              <p className="text-[14px] text-dc-normal">
                {u?.custom_status || u?.bio || fallback.activity || fallback.bio}
              </p>
            ) : null}
            {memberSince ? (
              <>
                <h4 className="text-[12px] font-bold text-dc-muted uppercase">Member Since</h4>
                <p className="text-[14px] text-dc-normal">{memberSince}</p>
              </>
            ) : null}
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onViewFull}
        className="mt-4 h-9 w-full rounded-[3px] bg-dc-blurple text-[14px] leading-4 font-medium text-white transition-colors hover:bg-dc-blurple-hover"
      >
        View Full Profile
      </button>
    </aside>
  );
}
