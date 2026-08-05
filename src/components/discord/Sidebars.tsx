import { useState } from "react";
import { cn } from "@/lib/utils";
import { dmList, getUser, type Server } from "@/lib/discord-data";
import { Avatar, ChannelIcon, UnreadBadge } from "./primitives";
import {
  ChevronDown,
  Plus,
  X,
  Users,
  Sparkles,
  Store,
  Compass,
  UserPlus,
  BookOpen,
  ListTree,
  Radio,
  Lock,
  ChevronRight,
} from "lucide-react";

export function DmSidebar({
  activeDm,
  onSelect,
}: {
  activeDm: string;
  onSelect: (id: string) => void;
}) {
  const nav = [
    { icon: Users, label: "Friends", badge: 1 },
    { icon: Sparkles, label: "Nitro" },
    { icon: Store, label: "Shop" },
    { icon: Compass, label: "Quests" },
  ];
  return (
    <>
      <div className="flex h-12 shrink-0 items-center px-2.5 shadow-[0_1px_0_rgba(0,0,0,0.2),0_1.5px_0_rgba(0,0,0,0.05)]">
        <button
          type="button"
          className="h-7 w-full rounded-[4px] bg-dc-rail px-1.5 text-left text-[13px] font-medium text-dc-muted transition-colors hover:bg-[#1a1b1e]"
        >
          Find or start a conversation
        </button>
      </div>
      <div className="dc-scroll flex-1 overflow-y-auto pt-2">
        <div className="px-2">
          {nav.map((n) => (
            <button
              key={n.label}
              type="button"
              className="group mb-0.5 flex h-[42px] w-full items-center gap-3 rounded-[4px] px-2 text-dc-muted transition-colors hover:bg-dc-modifier-hover hover:text-dc-header"
            >
              <n.icon className="h-6 w-6" strokeWidth={1.8} />
              <span className="flex-1 text-left text-[16px] leading-5 font-medium">{n.label}</span>
              {n.badge && <UnreadBadge count={n.badge} />}
            </button>
          ))}
        </div>
        <div className="mt-4 flex h-6 items-center justify-between px-[18px]">
          <span className="text-[12px] leading-4 font-semibold tracking-[0.02em] text-dc-muted uppercase hover:text-dc-header">
            Direct Messages
          </span>
          <Plus className="h-4 w-4 text-dc-muted hover:text-dc-header" strokeWidth={2.4} />
        </div>
        <div className="mt-1 px-2 pb-4">
          {dmList.map((dm) => {
            const u = getUser(dm.userId);
            const active = activeDm === dm.id;
            return (
              <button
                key={dm.id}
                type="button"
                onClick={() => onSelect(dm.id)}
                className={cn(
                  "group mb-0.5 flex h-[42px] w-full items-center gap-3 rounded-[4px] px-2 transition-colors",
                  active
                    ? "bg-dc-modifier-selected text-dc-header"
                    : "text-dc-muted hover:bg-dc-modifier-hover hover:text-dc-normal",
                )}
              >
                <Avatar src={u.avatar} alt={u.name} size={32} status={u.status} />
                <span className="min-w-0 flex-1 text-left">
                  <span className="flex items-center gap-1">
                    <span className="truncate text-[16px] leading-5 font-medium">{u.name}</span>
                    {u.tag && (
                      <span
                        className="shrink-0 rounded-[3px] px-1 text-[10px] leading-[14px] font-bold text-white uppercase"
                        style={{ backgroundColor: u.tag.kind === "bot" ? "#5865f2" : "#3f4147" }}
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
                <X
                  className="hidden h-4 w-4 shrink-0 text-dc-muted group-hover:block"
                  strokeWidth={2.2}
                />
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

export function ServerSidebar({
  server,
  activeChannel,
  onSelect,
}: {
  server: Server;
  activeChannel: string;
  onSelect: (id: string) => void;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  return (
    <>
      <button
        type="button"
        className="flex h-12 shrink-0 items-center justify-between px-4 text-dc-header shadow-[0_1px_0_rgba(0,0,0,0.2),0_1.5px_0_rgba(0,0,0,0.05)] transition-colors hover:bg-dc-modifier-hover"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-dc-blurple text-[10px] font-bold">
            {server.short.slice(0, 2)}
          </span>
          <span className="truncate text-[16px] leading-5 font-semibold">{server.name}</span>
        </span>
        <ChevronDown className="h-[18px] w-[18px] shrink-0" strokeWidth={2.4} />
      </button>

      <div className="dc-scroll flex-1 overflow-y-auto pb-6">
        <div className="px-2 pt-4">
          <button
            type="button"
            className="mb-2 flex h-8 w-full items-center justify-between rounded-[4px] bg-dc-modifier-hover px-2 text-[14px] font-semibold text-dc-header"
          >
            <span>Boost Goal</span>
            <span className="flex items-center gap-1 text-[12px] font-medium text-dc-muted">
              0/36 Boosts <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </button>
          {[
            { icon: BookOpen, label: "Server Guide" },
            { icon: ListTree, label: "Channels & Roles" },
          ].map((i) => (
            <button
              key={i.label}
              type="button"
              className="mb-0.5 flex h-8 w-full items-center gap-1.5 rounded-[4px] px-2 text-dc-muted transition-colors hover:bg-dc-modifier-hover hover:text-dc-normal"
            >
              <i.icon className="h-5 w-5" strokeWidth={1.9} />
              <span className="text-[16px] leading-5 font-medium">{i.label}</span>
            </button>
          ))}
          <div className="my-2 h-px bg-dc-divider" />
          <div className="mb-0.5 flex h-8 items-center gap-1.5 rounded-[4px] px-2 text-dc-muted">
            <Radio className="h-5 w-5" strokeWidth={1.9} />
            <span className="text-[16px] leading-5 font-medium">
              {server.short} Community Stage
            </span>
          </div>
          <div className="mb-2 flex h-8 items-center gap-1.5 rounded-[4px] px-2 text-dc-muted">
            <Lock className="h-5 w-5" strokeWidth={1.9} />
            <span className="text-[16px] leading-5 font-medium">Total Members: 4.39K</span>
          </div>
        </div>

        {server.groups.map((g) => {
          const isCollapsed = collapsed[g.id];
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
                <Plus className="ml-auto hidden h-4 w-4 group-hover:block" strokeWidth={2.4} />
              </button>
              {g.channels
                .filter((c) => !isCollapsed || c.id === activeChannel || c.unread)
                .map((c) => {
                  const active = c.id === activeChannel;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelect(c.id)}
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
                          <span className="text-[12px] leading-4 font-semibold text-dc-header">
                            1 New
                          </span>
                        )}
                        {!!c.unread && <UnreadBadge count={c.unread} />}
                        {!c.unread && !c.isNew && (
                          <UserPlus
                            className="hidden h-4 w-4 text-dc-muted group-hover:block"
                            strokeWidth={2}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
            </div>
          );
        })}
      </div>
    </>
  );
}
