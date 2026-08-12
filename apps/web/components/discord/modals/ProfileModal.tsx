"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  Link2,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  UserPlus,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDiscordApp } from "@/lib/discord-app-context";
import { openOrCreateDm } from "@/features/friends/useFriends";
import { resolveAvatarUrl } from "@/features/uploads/avatar";
import { upsertUser } from "@/lib/discord-data";
import type { ProfileDto } from "@/features/users/serialize";
import { Avatar } from "../primitives";
import {
  AVATAR_DECORATIONS,
  DISPLAY_NAME_FONTS,
  NAMEPLATES,
  PROFILE_EFFECTS,
  PROFILE_FRAMES,
} from "@/features/users/cosmetics";

type Connection = {
  id: string;
  provider: string;
  username: string;
  url: string | null;
  verified: boolean;
};

type Widget = { id: string; title: string; type: string; payload?: Record<string, unknown> };

type MutualServer = { id: string; name: string; icon_url: string | null };

type ProfilePayload = {
  profile: ProfileDto;
  connections: Connection[];
  widgets: Widget[];
  note: string | null;
  friendship: {
    status: string | null;
    friends_since: string | null;
    is_friend: boolean;
  };
  mutual_servers: MutualServer[];
  mutual_friends: ProfileDto[];
};

type Tab = "board" | "activity" | "mutual-friends" | "mutual-servers";

function formatDate(iso: string | null | undefined) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function linkifyBio(text: string) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a
        key={i}
        href={part}
        target="_blank"
        rel="noreferrer"
        className="text-dc-link hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        {part}
      </a>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

export function ProfileModal({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { me, customStatus, myStatus } = useDiscordApp();
  const router = useRouter();
  const isMe = userId === "me" || userId === me?.id;
  const targetId = isMe ? (me?.id ?? userId) : userId;

  const [data, setData] = useState<ProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("board");
  const [note, setNote] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);
  const [friendBusy, setFriendBusy] = useState(false);

  useEffect(() => {
    if (!targetId || targetId === "me") return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    void fetch(`/api/v1/users/${targetId}`)
      .then(async (r) => {
        const json = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(json.error?.message ?? "Failed to load profile");
        return json.data as ProfilePayload;
      })
      .then((payload) => {
        if (cancelled) return;
        setData(payload);
        setNote(payload.note ?? "");
        upsertUser({
          id: payload.profile.id,
          name: payload.profile.display_name,
          avatar: resolveAvatarUrl(payload.profile.avatar_url, payload.profile.username),
          color: payload.profile.accent_color ?? undefined,
          banner: payload.profile.banner_url ?? undefined,
          bio: payload.profile.bio ?? undefined,
          pronouns: payload.profile.pronouns ?? undefined,
          status:
            payload.profile.status === "invisible"
              ? "offline"
              : (payload.profile.status as "online" | "idle" | "dnd" | "offline"),
          activity: payload.profile.custom_status ?? undefined,
          tag: { label: payload.profile.username, kind: "badge" },
          memberSince: formatDate(payload.profile.created_at) ?? undefined,
        });
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [targetId]);

  const profile = data?.profile;
  const displayName = profile?.display_name ?? me?.name ?? "User";
  const username = profile?.username ?? "";
  const bannerColor =
    profile?.banner_color ?? profile?.accent_color ?? me?.color ?? "#5865f2";
  const bannerUrl = profile?.banner_url ?? (isMe ? me?.banner : null);
  const avatarUrl = profile
    ? resolveAvatarUrl(profile.avatar_url, profile.username)
    : (me?.avatar ?? "");
  const status = isMe
    ? myStatus
    : profile?.status === "invisible"
      ? "offline"
      : ((profile?.status as "online" | "idle" | "dnd" | "offline") ?? "offline");
  const activity = isMe
    ? customStatus || profile?.custom_status
    : profile?.custom_status;
  const pronouns = profile?.pronouns;
  const bio = profile?.bio;
  const memberSince = formatDate(profile?.created_at);
  const friendsSince = formatDate(data?.friendship.friends_since);
  const decoration = AVATAR_DECORATIONS.find((d) => d.id === (profile?.avatar_decoration ?? "none"));
  const effect = PROFILE_EFFECTS.find((e) => e.id === (profile?.profile_effect ?? "none"));
  const frame = PROFILE_FRAMES.find((f) => f.id === (profile?.profile_frame ?? "none"));
  const plate = NAMEPLATES.find((n) => n.id === (profile?.nameplate ?? "none"));
  const fontStyle =
    DISPLAY_NAME_FONTS.find((f) => f.id === (profile?.display_name_font ?? "default"))?.style ??
    DISPLAY_NAME_FONTS[0]!.style;

  const saveNote = async () => {
    if (isMe) return;
    const res = await fetch(`/api/v1/users/me/notes/${targetId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note }),
    });
    if (res.ok) {
      setNoteSaved(true);
      window.setTimeout(() => setNoteSaved(false), 1500);
    }
  };

  const message = async () => {
    try {
      const dmId = await openOrCreateDm(targetId);
      onClose();
      router.push(`/channels/@me/${dmId}`);
    } catch {
      /* ignore */
    }
  };

  const addFriend = async () => {
    if (!username || friendBusy) return;
    setFriendBusy(true);
    await fetch("/api/v1/friends/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    });
    setFriendBusy(false);
    // refresh friendship
    const res = await fetch(`/api/v1/users/${targetId}`);
    const json = await res.json().catch(() => ({}));
    if (res.ok) setData(json.data);
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: "board", label: "Board" },
    { id: "activity", label: "Activity" },
    {
      id: "mutual-friends",
      label:
        (data?.mutual_friends.length ?? 0) === 0
          ? "No Mutual Friends"
          : `${data!.mutual_friends.length} Mutual Friend${data!.mutual_friends.length === 1 ? "" : "s"}`,
    },
    {
      id: "mutual-servers",
      label: `${data?.mutual_servers.length ?? 0} Mutual Server${(data?.mutual_servers.length ?? 0) === 1 ? "" : "s"}`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="relative flex h-[min(740px,92vh)] w-full max-w-[920px] overflow-hidden rounded-[12px] bg-[#1e1f22] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        style={{
          border: frame && frame.id !== "none" ? frame.border : undefined,
        }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 text-dc-muted hover:text-dc-header"
        >
          <X className="h-6 w-6" />
        </button>

        {/* Left identity column */}
        <aside className="dc-scroll flex w-[340px] shrink-0 flex-col overflow-y-auto bg-[#2b2d31]">
          {loading ? (
            <div className="flex flex-1 items-center justify-center p-8 text-dc-muted">
              Loading…
            </div>
          ) : error || !profile ? (
            <div className="flex flex-1 items-center justify-center p-8 text-dc-red">
              {error ?? "Profile unavailable"}
            </div>
          ) : (
            <>
              <div
                className="relative h-[120px] shrink-0 bg-cover bg-center"
                style={{
                  backgroundColor: bannerColor,
                  backgroundImage: bannerUrl ? `url(${bannerUrl})` : undefined,
                }}
              >
                {effect && effect.id !== "none" ? (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{ background: effect.css }}
                  />
                ) : null}
              </div>

              <div className="relative px-4 pb-5">
                <div className="-mt-12 flex items-end gap-2">
                  <div
                    className="rounded-full p-[3px]"
                    style={{
                      background:
                        decoration && decoration.id !== "none" ? decoration.ring : "transparent",
                    }}
                  >
                    <div className="rounded-full border-[6px] border-[#2b2d31]">
                      <Avatar
                        src={avatarUrl}
                        alt={displayName}
                        size={80}
                        status={status}
                        ring="#2b2d31"
                      />
                    </div>
                  </div>
                  {activity ? (
                    <div className="mb-2 max-w-[170px] rounded-[12px] bg-[#1e1f22] px-2.5 py-1.5 text-[12px] text-dc-normal">
                      {activity}
                    </div>
                  ) : null}
                </div>

                <h2 className="mt-3 text-[24px] leading-7 text-dc-header" style={fontStyle}>
                  {displayName}
                </h2>
                <p className="mt-0.5 text-[14px] text-dc-muted">
                  {username}
                  {pronouns ? ` · ${pronouns}` : null}
                  {isMe && !pronouns ? (
                    <>
                      {" · "}
                      <Link
                        href="/settings/profiles"
                        className="text-dc-link hover:underline"
                        onClick={onClose}
                      >
                        Add pronouns
                      </Link>
                    </>
                  ) : null}
                </p>

                {isMe ? (
                  <Link
                    href="/settings/profiles"
                    onClick={onClose}
                    className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-[3px] bg-[#4e5058] text-[14px] font-medium text-white hover:bg-[#6d6f78]"
                  >
                    <Pencil className="h-4 w-4" /> Edit Profile
                  </Link>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void message()}
                      className="flex h-9 flex-1 items-center justify-center gap-2 rounded-[3px] bg-dc-blurple text-[14px] font-medium text-white hover:bg-dc-blurple-hover"
                    >
                      <MessageSquare className="h-4 w-4" /> Message
                    </button>
                    {!data?.friendship.is_friend ? (
                      <button
                        type="button"
                        disabled={friendBusy}
                        onClick={() => void addFriend()}
                        title="Add Friend"
                        className="flex h-9 w-9 items-center justify-center rounded-[3px] bg-[#4e5058] text-white hover:bg-[#6d6f78] disabled:opacity-50"
                      >
                        <UserPlus className="h-4 w-4" />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="flex h-9 w-9 items-center justify-center rounded-[3px] bg-[#4e5058] text-white hover:bg-[#6d6f78]"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <div className="mt-4 space-y-3 border-t border-dc-divider pt-4 text-[14px]">
                  {bio ? (
                    <div>
                      <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                        About Me
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-dc-normal">{linkifyBio(bio)}</p>
                    </div>
                  ) : null}

                  {(memberSince || friendsSince) && (
                    <div className="flex flex-wrap gap-x-6 gap-y-2">
                      {memberSince ? (
                        <div>
                          <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                            Member Since
                          </p>
                          <p className="mt-1 text-dc-normal">{memberSince}</p>
                        </div>
                      ) : null}
                      {friendsSince ? (
                        <div>
                          <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                            Friends Since
                          </p>
                          <p className="mt-1 text-dc-normal">{friendsSince}</p>
                        </div>
                      ) : null}
                    </div>
                  )}

                  {(data?.connections.length ?? 0) > 0 ? (
                    <div>
                      <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                        Connections
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {data!.connections.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center gap-2 rounded-[8px] bg-[#1e1f22] px-2.5 py-2"
                          >
                            <Link2 className="h-4 w-4 shrink-0 text-dc-muted" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13px] font-semibold capitalize text-dc-header">
                                {c.provider}
                              </p>
                              <p className="truncate text-[12px] text-dc-muted">{c.username}</p>
                            </div>
                            {c.url ? (
                              <a
                                href={c.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-dc-muted hover:text-dc-header"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {/* Private note — Discord feature: only YOU see this about them */}
                  {!isMe ? (
                    <div>
                      <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                        Note (only visible to you)
                      </p>
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        onBlur={() => void saveNote()}
                        maxLength={256}
                        rows={2}
                        placeholder="Click to add a note"
                        className="mt-1 w-full resize-none rounded-[4px] bg-[#1e1f22] px-2.5 py-2 text-[13px] text-dc-normal outline-none placeholder:text-dc-muted"
                      />
                      {noteSaved ? (
                        <p className="mt-1 text-[12px] text-dc-green">Note saved</p>
                      ) : (
                        <p className="mt-1 text-[11px] text-dc-muted">
                          Private reminder about this user — they never see it.
                        </p>
                      )}
                    </div>
                  ) : null}

                  {plate && plate.id !== "none" ? (
                    <div
                      className="h-6 rounded-full"
                      style={{ background: plate.gradient }}
                      title="Nameplate"
                    />
                  ) : null}
                </div>
              </div>
            </>
          )}
        </aside>

        {/* Right tabs */}
        <main className="dc-scroll flex min-w-0 flex-1 flex-col overflow-y-auto bg-[#313338] px-6 pt-6 pb-8">
          <div className="flex flex-wrap gap-5 border-b border-dc-divider pr-10">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "pb-3 text-[16px] font-semibold",
                  tab === t.id
                    ? "border-b-2 border-white text-dc-header"
                    : "text-dc-muted hover:text-dc-header",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "board" ? (
            <div className="mt-6">
              {(data?.widgets.length ?? 0) === 0 ? (
                <div className="rounded-[8px] bg-[#2b2d31] p-8 text-center text-dc-muted">
                  <p className="text-[16px] font-semibold text-dc-header">No widgets yet</p>
                  <p className="mt-1 text-[14px]">
                    {isMe
                      ? "Add widgets from Edit Profile."
                      : "This user hasn’t added any profile widgets."}
                  </p>
                  {isMe ? (
                    <Link
                      href="/settings/profiles"
                      onClick={onClose}
                      className="mt-4 inline-flex h-9 items-center rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white"
                    >
                      Edit Profile
                    </Link>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-3">
                  {data!.widgets.map((w) => {
                    const games = Array.isArray(w.payload?.games)
                      ? (w.payload!.games as string[])
                      : null;
                    return (
                      <div key={w.id} className="rounded-[8px] bg-[#2b2d31] p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="text-[16px] font-bold text-dc-header">{w.title}</h3>
                          <MoreHorizontal className="h-4 w-4 text-dc-muted" />
                        </div>
                        {games && games.length ? (
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {games.map((g) => (
                              <div
                                key={g}
                                className="flex aspect-[3/4] items-end rounded-[6px] bg-[#1e1f22] p-2 text-[11px] font-semibold text-dc-header"
                              >
                                {g}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[13px] text-dc-muted capitalize">{w.type}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {tab === "activity" ? (
            <div className="mt-6 space-y-3">
              {activity ? (
                <div className="flex items-center gap-3 rounded-[8px] bg-[#2b2d31] p-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-[8px] bg-[#5865f2]/20 text-[20px]">
                    💬
                  </div>
                  <div>
                    <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                      Custom Status
                    </p>
                    <p className="text-[16px] font-semibold text-dc-header">{activity}</p>
                  </div>
                </div>
              ) : (
                <p className="text-center text-[14px] text-dc-muted">No recent activity to show.</p>
              )}
            </div>
          ) : null}

          {tab === "mutual-friends" ? (
            <div className="mt-6">
              {(data?.mutual_friends.length ?? 0) === 0 ? (
                <p className="text-center text-[14px] text-dc-muted">No mutual friends.</p>
              ) : (
                <div className="space-y-1">
                  {data!.mutual_friends.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center gap-3 rounded-[8px] px-2 py-2 hover:bg-dc-modifier-hover"
                    >
                      <Avatar
                        src={resolveAvatarUrl(f.avatar_url, f.username)}
                        alt={f.display_name}
                        size={40}
                        status={f.status === "invisible" ? "offline" : f.status}
                      />
                      <div>
                        <p className="text-[16px] font-semibold text-dc-header">{f.display_name}</p>
                        <p className="text-[14px] text-dc-muted">{f.username}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {tab === "mutual-servers" ? (
            <div className="mt-6">
              {(data?.mutual_servers.length ?? 0) === 0 ? (
                <p className="text-center text-[14px] text-dc-muted">No mutual servers.</p>
              ) : (
                <div className="space-y-1">
                  {data!.mutual_servers.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        router.push(`/channels/${s.id}`);
                      }}
                      className="flex w-full items-center gap-3 rounded-[8px] px-2 py-2 text-left hover:bg-dc-modifier-hover"
                    >
                      <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-[8px] bg-dc-blurple text-[14px] font-bold text-white">
                        {s.icon_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={s.icon_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          s.name.slice(0, 1).toUpperCase()
                        )}
                      </div>
                      <p className="text-[16px] font-semibold text-dc-header">{s.name}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}
