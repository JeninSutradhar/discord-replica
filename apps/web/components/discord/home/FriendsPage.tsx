"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/discord/primitives";
import { useDiscordApp } from "@/lib/discord-app-context";
import { openOrCreateDm, useFriends } from "@/features/friends/useFriends";
import { upsertUser } from "@/lib/discord-data";
import { MessageSquare, MoreVertical, Phone, UserPlus, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = "online" | "all" | "pending" | "blocked" | "add";

export function FriendsPage() {
  const [tab, setTab] = useState<Tab>("online");
  const [addName, setAddName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { openProfile } = useDiscordApp();
  const router = useRouter();
  const friends = useFriends();

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "online", label: "Online", count: friends.online.length || undefined },
    { id: "all", label: "All", count: friends.all.length || undefined },
    {
      id: "pending",
      label: "Pending",
      count: friends.incoming.length + friends.outgoing.length || undefined,
    },
    { id: "blocked", label: "Blocked", count: friends.blocked.length || undefined },
    { id: "add", label: "Add Friend" },
  ];

  const list =
    tab === "online"
      ? friends.online
      : tab === "all"
        ? friends.all
        : tab === "blocked"
          ? friends.blocked
          : [];

  const openDm = async (userId: string) => {
    try {
      const dmId = await openOrCreateDm(userId);
      router.push(`/channels/@me/${dmId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to open DM");
    }
  };

  const ensureUser = (item: (typeof list)[0]) => {
    upsertUser({
      id: item.user.id,
      name: item.user.display_name,
      avatar: item.user.avatar_url ?? "",
      status: item.user.status === "invisible" ? "offline" : (item.user.status as "online"),
      activity: item.activity ?? item.user.custom_status ?? undefined,
      tag: { label: item.user.username, kind: "badge" },
    });
  };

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
            {t.count != null ? ` — ${t.count}` : null}
          </button>
        ))}
      </header>

      <div className="dc-scroll flex-1 overflow-y-auto px-4 py-4">
        {error ? <p className="mb-3 text-[14px] text-dc-red">{error}</p> : null}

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
                  setError(null);
                }}
                placeholder="Enter a Username"
                className="flex-1 bg-transparent text-[16px] text-dc-header outline-none"
              />
              <button
                type="button"
                disabled={!addName.trim() || friends.request.isPending}
                onClick={() => {
                  friends.request.mutate(addName.trim(), {
                    onSuccess: () => {
                      setAddName("");
                      setTab("pending");
                    },
                    onError: (e) => setError(e.message),
                  });
                }}
                className="rounded-[3px] bg-dc-blurple px-4 py-2 text-[14px] font-medium text-white disabled:opacity-50"
              >
                Send Friend Request
              </button>
            </div>
          </div>
        )}

        {tab === "pending" && (
          <div>
            {!friends.incoming.length && !friends.outgoing.length ? (
              <p className="py-16 text-center text-[16px] text-dc-muted">
                There are no pending friend requests.
              </p>
            ) : (
              <>
                {friends.incoming.map((p) => {
                  ensureUser(p);
                  return (
                    <div
                      key={`in-${p.friendship_id}`}
                      className="mb-1 flex items-center gap-3 rounded-[8px] border-t border-dc-divider px-2 py-2"
                    >
                      <Avatar
                        src={p.user.avatar_url ?? ""}
                        alt={p.user.display_name}
                        size={32}
                        status={
                          p.user.status === "invisible"
                            ? "offline"
                            : (p.user.status as "online")
                        }
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-dc-header">{p.user.display_name}</p>
                        <p className="text-[12px] text-dc-muted">Incoming Friend Request</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => p.friendship_id && friends.accept.mutate(p.friendship_id)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2b2d31] text-dc-green"
                      >
                        <Check className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => p.friendship_id && friends.reject.mutate(p.friendship_id)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2b2d31] text-dc-muted"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  );
                })}
                {friends.outgoing.map((p) => {
                  ensureUser(p);
                  return (
                    <div
                      key={`out-${p.friendship_id}`}
                      className="mb-1 flex items-center gap-3 rounded-[8px] border-t border-dc-divider px-2 py-2"
                    >
                      <Avatar
                        src={p.user.avatar_url ?? ""}
                        alt={p.user.display_name}
                        size={32}
                        status={
                          p.user.status === "invisible"
                            ? "offline"
                            : (p.user.status as "online")
                        }
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-dc-header">{p.user.display_name}</p>
                        <p className="text-[12px] text-dc-muted">Outgoing Friend Request</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => p.friendship_id && friends.cancel.mutate(p.friendship_id)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2b2d31] text-dc-muted"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}

        {(tab === "online" || tab === "all" || tab === "blocked") && (
          <div>
            {!list.length ? (
              <p className="py-16 text-center text-[16px] text-dc-muted">
                {tab === "online"
                  ? "No one’s around to play with Wumpus."
                  : tab === "all"
                    ? "No friends yet. Add someone by username."
                    : "You haven’t blocked anyone."}
              </p>
            ) : (
              <>
                <h3 className="mb-2 text-[12px] font-semibold tracking-wide text-dc-muted uppercase">
                  {tab === "online" ? "Online" : tab === "all" ? "All Friends" : "Blocked"} —{" "}
                  {list.length}
                </h3>
                {list.map((f) => {
                  ensureUser(f);
                  return (
                    <div
                      key={f.user.id}
                      className="group mb-1 flex items-center gap-3 rounded-[8px] border-t border-dc-divider px-2 py-2 hover:bg-dc-modifier-hover"
                    >
                      <button type="button" onClick={() => openProfile(f.user.id)}>
                        <Avatar
                          src={f.user.avatar_url ?? ""}
                          alt={f.user.display_name}
                          size={32}
                          status={
                            f.user.status === "invisible"
                              ? "offline"
                              : (f.user.status as "online")
                          }
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-dc-header">{f.user.display_name}</p>
                        <p className="truncate text-[12px] text-dc-muted">
                          {f.activity || f.user.custom_status || f.user.status}
                        </p>
                      </div>
                      {tab !== "blocked" ? (
                        <button
                          type="button"
                          onClick={() => void openDm(f.user.id)}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2b2d31] text-dc-muted opacity-0 group-hover:opacity-100 hover:text-dc-header"
                        >
                          <MessageSquare className="h-5 w-5" />
                        </button>
                      ) : null}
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
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
