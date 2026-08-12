import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { getUser, type Server } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import { useDmList } from "@/features/dms/useDmList";
import { useVoiceStates } from "@/features/voice/useVoiceStates";
import { useServerPermissions } from "@/features/permissions/useServerPermissions";
import { Avatar, ChannelIcon, UnreadBadge } from "./primitives";
import { ChannelSkeleton } from "./loading/Skeletons";
import {
  ChevronDown,
  Plus,
  X,
  Users,
  Sparkles,
  Store,
  Compass,
  UserPlus,
  ChevronRight,
  Search,
  Settings,
  MicOff,
} from "lucide-react";

export function DmSidebar({ activeDm, activeNav }: { activeDm?: string; activeNav?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: dmList = [], isLoading, refetch } = useDmList();
  const { openModal } = useDiscordApp();
  const nav = [
    { icon: Users, label: "Friends" },
    { icon: Sparkles, label: "Nitro", to: "/channels/nitro" as const },
    { icon: Store, label: "Shop", to: "/channels/shop" as const },
    { icon: Compass, label: "Quests", to: "/channels/quests" as const },
  ];

  return (
    <>
      <div className="flex h-12 shrink-0 items-center px-2.5 shadow-[0_1px_0_rgba(0,0,0,0.2),0_1.5px_0_rgba(0,0,0,0.05)]">
        <button
          type="button"
          className="h-7 w-full rounded-[4px] bg-dc-rail px-1.5 text-left text-[13px] font-medium text-dc-muted transition-colors hover:bg-[#1a1b1e]"
          onClick={() => {
            document.dispatchEvent(new CustomEvent("dc-open-quick-switcher"));
          }}
        >
          Find or start a conversation
        </button>
      </div>
      <div className="dc-scroll flex-1 overflow-y-auto pt-2">
        <div className="px-2">
          {nav.map((n) => {
            const active =
              activeNav === n.label.toLowerCase() ||
              (n.label === "Friends" &&
                (pathname === "/channels/@me" || pathname === "/channels/@me/"));
            const className = cn(
              "group mb-0.5 flex h-[42px] w-full items-center gap-3 rounded-[4px] px-2 transition-colors",
              active
                ? "bg-dc-modifier-selected text-dc-header"
                : "text-dc-muted hover:bg-dc-modifier-hover hover:text-dc-header",
            );
            const inner = (
              <>
                <n.icon className="h-6 w-6" strokeWidth={1.8} />
                <span className="flex-1 text-left text-[16px] leading-5 font-medium">{n.label}</span>
                {n.label === "Nitro" && !active && (
                  <span className="rounded-[3px] bg-dc-blurple px-1 text-[10px] font-bold text-white uppercase">
                    New
                  </span>
                )}
              </>
            );
            if (n.label === "Friends") {
              return (
                <Link key={n.label} href="/channels/@me" className={className}>
                  {inner}
                </Link>
              );
            }
            return (
              <Link key={n.label} href={n.to!} className={className}>
                {inner}
              </Link>
            );
          })}
        </div>
        <div className="mt-4 flex h-6 items-center justify-between px-[18px]">
          <span className="text-[12px] leading-4 font-semibold tracking-[0.02em] text-dc-muted uppercase hover:text-dc-header">
            Direct Messages
          </span>
          <button
            type="button"
            title="New Group DM"
            onClick={() => openModal("create-group-dm")}
            className="text-dc-muted hover:text-dc-header"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>
        <div className="mt-1 px-2 pb-4">
          {isLoading ? (
            <p className="px-2 py-2 text-[13px] text-dc-muted">Loading…</p>
          ) : !dmList.length ? (
            <p className="px-2 py-2 text-[13px] text-dc-muted">
              No direct messages yet. Message a friend from the Friends tab.
            </p>
          ) : (
            dmList.map((dm) => {
              const u = getUser(dm.userId);
              const active = activeDm === dm.id;
              return (
                <Link
                  key={dm.id}
                  href={`/channels/@me/${dm.id}`}
                  className={cn(
                    "group mb-0.5 flex h-[42px] w-full items-center gap-3 rounded-[4px] px-2 transition-colors",
                    active
                      ? "bg-dc-modifier-selected text-dc-header"
                      : "text-dc-muted hover:bg-dc-modifier-hover hover:text-dc-normal",
                  )}
                >
                  <Avatar
                    src={dm.avatar || u.avatar}
                    alt={dm.name}
                    size={32}
                    status={u.status}
                  />
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-[16px] leading-5 font-medium">
                      {dm.name}
                    </span>
                    {dm.activity && (
                      <span className="block truncate text-[12px] leading-4 text-dc-muted">
                        {dm.activity}
                      </span>
                    )}
                  </span>
                  <X
                    className="hidden h-4 w-4 shrink-0 text-dc-muted group-hover:block hover:text-dc-header"
                    strokeWidth={2.2}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      void (async () => {
                        await fetch(`/api/v1/dms/${dm.id}/hide`, { method: "POST" });
                        await refetch();
                        if (active) router.push("/channels/@me");
                      })();
                    }}
                  />
                </Link>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}

export function ServerSidebar({
  server,
  activeChannel,
}: {
  server: Server;
  activeChannel: string;
}) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const { openModal, openInvite, openCreateChannel, openChannelSettings, joinVoice, voiceChannel } =
    useDiscordApp();
  const voiceStates = useVoiceStates(server.id);
  const { data: serverPerms } = useServerPermissions(server.id);
  const canManageChannels = serverPerms?.manage_channels || serverPerms?.is_owner;
  const memberCount =
    server.memberCount ??
    server.memberGroups.reduce((n, g) => n + g.userIds.length, 0);
  const boost = server.boostGoal;

  return (
    <>
      <button
        type="button"
        onClick={() => document.dispatchEvent(new CustomEvent("dc-server-menu", { detail: server.id }))}
        className="flex h-12 shrink-0 items-center justify-between px-4 text-dc-header shadow-[0_1px_0_rgba(0,0,0,0.2),0_1.5px_0_rgba(0,0,0,0.05)] transition-colors hover:bg-dc-modifier-hover"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          {server.icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={server.icon} alt="" className="h-5 w-5 shrink-0 rounded-full object-cover" />
          ) : (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-dc-blurple text-[10px] font-bold">
              {server.short.slice(0, 2)}
            </span>
          )}
          <span className="truncate text-[16px] leading-5 font-semibold">{server.name}</span>
        </span>
        <ChevronDown className="h-[18px] w-[18px] shrink-0" strokeWidth={2.4} />
      </button>

      <div className="dc-scroll flex-1 overflow-y-auto pb-6">
        <div className="px-2 pt-4">
          {boost ? (
            <>
              <button
                type="button"
                className="mb-2 flex h-8 w-full items-center justify-between rounded-[4px] bg-dc-modifier-hover px-2 text-[14px] font-semibold text-dc-header"
              >
                <span>Server Boost</span>
                <span className="flex items-center gap-1 text-[12px] font-medium text-dc-muted">
                  Level {boost.current} <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </button>
              <div className="mb-2 h-1 overflow-hidden rounded-full bg-dc-rail">
                <div
                  className="h-full rounded-full bg-[#ff73fa]"
                  style={{
                    width: `${Math.min(100, ((boost.current + 1) / (boost.target || 1)) * 100)}%`,
                  }}
                />
              </div>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => openModal("browse-channels")}
            className="mb-0.5 flex h-8 w-full items-center gap-1.5 rounded-[4px] px-2 text-dc-muted transition-colors hover:bg-dc-modifier-hover hover:text-dc-normal"
          >
            <Search className="h-5 w-5" strokeWidth={1.9} />
            <span className="text-[16px] leading-5 font-medium">Browse Channels</span>
          </button>
          <div className="mb-2 flex h-8 items-center gap-1.5 rounded-[4px] px-2 text-dc-muted">
            <Users className="h-5 w-5" strokeWidth={1.9} />
            <span className="text-[16px] leading-5 font-medium">
              Members: {memberCount.toLocaleString()}
            </span>
          </div>
          <div className="my-2 h-px bg-dc-divider" />
        </div>

        {!server.groups.length ? (
          <ChannelSkeleton />
        ) : (
          server.groups.map((g) => {
          const isCollapsed = collapsed[g.id];
          const parentForCreate = ["text", "voice", "uncategorized"].includes(g.id) ? null : g.id;
          return (
            <div key={g.id} className="mt-4 px-2">
              <button
                type="button"
                onClick={() => setCollapsed((c) => ({ ...c, [g.id]: !c[g.id] }))}
                className="group flex h-6 w-full items-center gap-0.5 pr-2 pl-1 text-[12px] leading-4 font-semibold tracking-[0.02em] text-dc-muted uppercase transition-colors hover:text-dc-header"
              >
                <ChevronDown
                  className={cn(
                    "h-3 w-3 shrink-0 transition-transform",
                    isCollapsed && "-rotate-90",
                  )}
                  strokeWidth={3}
                />
                <span className="truncate">{g.name}</span>
                {canManageChannels ? (
                  <Plus
                    className="ml-auto hidden h-4 w-4 group-hover:block"
                    strokeWidth={2.4}
                    onClick={(e) => {
                      e.stopPropagation();
                      openCreateChannel(server.id, parentForCreate);
                    }}
                  />
                ) : null}
              </button>
              {g.channels
                .filter((c) => !isCollapsed || c.id === activeChannel || c.unread)
                .map((c) => {
                  const active = c.id === activeChannel;
                  const inVoice =
                    voiceChannel?.serverId === server.id && voiceChannel.channelId === c.id;
                  if (c.kind === "voice") {
                    const occupants = voiceStates.filter((v) => v.channel_id === c.id);
                    return (
                      <div key={c.id} className="mb-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            joinVoice(server.id, c.id);
                            router.push(`/channels/${server.id}/${c.id}`);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            openChannelSettings(c.id);
                          }}
                          className={cn(
                            "group flex h-8 w-full items-center gap-1.5 rounded-[4px] px-2 transition-colors",
                            inVoice
                              ? "bg-dc-modifier-selected text-dc-header"
                              : "text-dc-muted hover:bg-dc-modifier-hover hover:text-dc-normal",
                          )}
                        >
                          <ChannelIcon kind="voice" className="text-dc-faint" />
                          <span className="truncate text-[16px] leading-5 font-medium">{c.name}</span>
                          <Settings
                            className="ml-auto hidden h-3.5 w-3.5 text-dc-muted group-hover:block"
                            strokeWidth={2}
                            onClick={(e) => {
                              e.stopPropagation();
                              openChannelSettings(c.id);
                            }}
                          />
                        </button>
                        {occupants.length > 0 ? (
                          <ul className="mb-1 ml-[10px] space-y-px pl-[26px]">
                            {occupants.map((v) => {
                              const u = getUser(v.user_id);
                              return (
                                <li key={v.user_id}>
                                  <button
                                    type="button"
                                    className="flex h-[30px] w-full items-center gap-2 rounded-[4px] px-2 text-left text-dc-muted transition-colors hover:bg-dc-modifier-hover hover:text-dc-normal"
                                  >
                                    <Avatar
                                      src={u.avatar}
                                      alt={u.name}
                                      size={24}
                                      status={u.status}
                                    />
                                    <span className="min-w-0 flex-1 truncate text-[14px] leading-4 font-medium">
                                      {u.name}
                                    </span>
                                    {(v.self_mute || v.mute) && (
                                      <MicOff
                                        className="h-3.5 w-3.5 shrink-0 text-dc-red"
                                        strokeWidth={2.2}
                                      />
                                    )}
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        ) : null}
                      </div>
                    );
                  }
                  return (
                    <Link
                      key={c.id}
                      href={`/channels/${server.id}/${c.id}`}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        openChannelSettings(c.id);
                      }}
                      className={cn(
                        "group mb-0.5 flex h-8 w-full items-center gap-1.5 rounded-[4px] px-2 transition-colors",
                        active
                          ? "bg-dc-modifier-selected text-dc-header"
                          : c.unread
                            ? "text-dc-header hover:bg-dc-modifier-hover"
                            : "text-dc-muted hover:bg-dc-modifier-hover hover:text-dc-normal",
                      )}
                    >
                      <ChannelIcon
                        kind={c.kind}
                        className={cn(active ? "text-dc-normal" : "text-dc-faint")}
                      />
                      {c.emoji && <span className="text-[14px] leading-none">{c.emoji}</span>}
                      <span className="truncate text-[16px] leading-5 font-medium">{c.name}</span>
                      <span className="ml-auto flex shrink-0 items-center gap-1.5">
                        {c.isNew && (
                          <span className="rounded-full bg-[#5865f2] px-1.5 text-[11px] leading-4 font-semibold text-white">
                            {c.unread ? `${c.unread} New` : "1 New"}
                          </span>
                        )}
                        {!!c.unread && !c.isNew && <UnreadBadge count={c.unread} />}
                        {!c.unread && !c.isNew && (
                          <>
                            <Settings
                              className="hidden h-3.5 w-3.5 text-dc-muted group-hover:block"
                              strokeWidth={2}
                              onClick={(e) => {
                                e.preventDefault();
                                openChannelSettings(c.id);
                              }}
                            />
                            <UserPlus
                              className="hidden h-4 w-4 text-dc-muted group-hover:block"
                              strokeWidth={2}
                              onClick={(e) => {
                                e.preventDefault();
                                openInvite(server.id);
                              }}
                            />
                          </>
                        )}
                      </span>
                    </Link>
                  );
                })}
            </div>
          );
        })
        )}
      </div>
    </>
  );
}
