import { dmList, getUser } from "@/lib/discord-data";
import {
  allFriends,
  blockedUsers,
  onlineFriends,
  pendingIncoming,
  pendingOutgoing,
} from "@/lib/mock/friends";
import { Avatar } from "@/components/discord/primitives";
import { useDiscordApp } from "@/lib/discord-app-context";
import { MessageSquare, MoreVertical, Phone, UserPlus, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

type Tab = "online" | "all" | "pending" | "blocked" | "add";

function dmIdForUser(userId: string) {
  return dmList.find((d) => d.userId === userId)?.id ?? dmList[0]!.id;
}

export function FriendsPage() {
  const [tab, setTab] = useState<Tab>("online");
  const [addName, setAddName] = useState("");
  const [sent, setSent] = useState(false);
  const { openProfile } = useDiscordApp();

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "online", label: "Online", count: onlineFriends.length },
    { id: "all", label: "All", count: allFriends.length },
    { id: "pending", label: "Pending", count: pendingIncoming.length + pendingOutgoing.length },
    { id: "blocked", label: "Blocked" },
    { id: "add", label: "Add Friend" },
  ];

  const list =
    tab === "online" ? onlineFriends : tab === "all" ? allFriends : tab === "blocked" ? blockedUsers : [];

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-dc-chat">
      <header className="flex h-12 shrink-0 items-center gap-4 px-4 shadow-[0_1px_0_rgba(0,0,0,0.2)]">
        <div className="flex items-center gap-2 text-dc-header">
          <UserPlus className="h-6 w-6 text-dc-muted" />
          <span className="text-[16px] font-semibold">Friends</span>
        </div>
        <div className="h-6 w-px bg-dc-divider" />
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-[4px] px-2 py-0.5 text-[16px] font-medium",
              tab === t.id
                ? t.id === "add"
                  ? "bg-dc-green text-white"
                  : "bg-dc-modifier-selected text-dc-header"
                : t.id === "add"
                  ? "bg-dc-green/20 text-dc-green"
                  : "text-dc-muted hover:text-dc-header",
            )}
          >
            {t.label}
          </button>
        ))}
      </header>

      <div className="dc-scroll flex-1 overflow-y-auto px-4 py-4">
        {tab === "add" && (
          <div className="mx-auto max-w-2xl">
            <h2 className="text-[16px] font-semibold text-dc-header uppercase">Add Friend</h2>
            <p className="mt-2 text-[14px] text-dc-muted">
              You can add friends with their Discord username.
            </p>
            <div className="mt-4 flex gap-3 rounded-[8px] bg-dc-input p-3">
              <input
                value={addName}
                onChange={(e) => {
                  setAddName(e.target.value);
                  setSent(false);
                }}
                placeholder="Enter a Username#0000"
                className="flex-1 bg-transparent text-[16px] outline-none"
              />
              <button
                type="button"
                onClick={() => setSent(true)}
                disabled={!addName.trim()}
                className="h-8 rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white disabled:opacity-50"
              >
                Send Friend Request
              </button>
            </div>
            {sent && (
              <p className="mt-3 text-[14px] text-dc-green">
                Success! Your friend request to {addName} was sent.
              </p>
            )}
          </div>
        )}

        {tab === "pending" && (
          <div>
            <h3 className="mb-2 text-[12px] font-semibold tracking-wide text-dc-muted uppercase">
              Incoming — {pendingIncoming.length}
            </h3>
            {pendingIncoming.map((p) => {
              const u = getUser(p.userId);
              return (
                <div
                  key={p.userId}
                  className="mb-1 flex items-center gap-3 rounded-[8px] px-2 py-2 hover:bg-dc-modifier-hover"
                >
                  <Avatar src={u.avatar} alt={u.name} size={32} status={u.status} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-dc-header">{u.name}</p>
                    <p className="text-[12px] text-dc-muted">Incoming Friend Request · {p.since}</p>
                  </div>
                  <button type="button" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2b2d31] text-dc-green">
                    <Check className="h-5 w-5" />
                  </button>
                  <button type="button" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2b2d31] text-dc-muted">
                    <X className="h-5 w-5" />
                  </button>
                </div>
              );
            })}
            <h3 className="mt-6 mb-2 text-[12px] font-semibold tracking-wide text-dc-muted uppercase">
              Outgoing — {pendingOutgoing.length}
            </h3>
            {pendingOutgoing.map((p) => {
              const u = getUser(p.userId);
              return (
                <div
                  key={p.userId}
                  className="mb-1 flex items-center gap-3 rounded-[8px] px-2 py-2 hover:bg-dc-modifier-hover"
                >
                  <Avatar src={u.avatar} alt={u.name} size={32} status={u.status} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-dc-header">{u.name}</p>
                    <p className="text-[12px] text-dc-muted">Outgoing Friend Request</p>
                  </div>
                  <button type="button" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2b2d31] text-dc-muted">
                    <X className="h-5 w-5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {(tab === "online" || tab === "all" || tab === "blocked") && (
          <div>
            <h3 className="mb-2 text-[12px] font-semibold tracking-wide text-dc-muted uppercase">
              {tab === "online" ? "Online" : tab === "all" ? "All Friends" : "Blocked"} — {list.length}
            </h3>
            {list.map((f) => {
              const u = getUser(f.userId);
              return (
                <div
                  key={f.userId}
                  className="group mb-1 flex items-center gap-3 rounded-[8px] border-t border-dc-divider px-2 py-2 hover:bg-dc-modifier-hover"
                >
                  <button type="button" onClick={() => openProfile(f.userId)}>
                    <Avatar src={u.avatar} alt={u.name} size={32} status={u.status} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-dc-header">{u.name}</p>
                    <p className="truncate text-[12px] text-dc-muted">
                      {"activity" in f && f.activity ? f.activity : u.status}
                    </p>
                  </div>
                  <Link
                    to="/channels/$serverId/$channelId"
                    params={{ serverId: "@me", channelId: dmIdForUser(f.userId) }}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2b2d31] text-dc-muted opacity-0 group-hover:opacity-100 hover:text-dc-header"
                  >
                    <MessageSquare className="h-5 w-5" />
                  </Link>
                  <button
                    type="button"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2b2d31] text-dc-muted opacity-0 group-hover:opacity-100"
                  >
                    <Phone className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2b2d31] text-dc-muted opacity-0 group-hover:opacity-100"
                  >
                    <MoreVertical className="h-5 w-5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
