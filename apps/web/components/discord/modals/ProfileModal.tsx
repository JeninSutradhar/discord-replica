"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getUser } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import { openOrCreateDm } from "@/features/friends/useFriends";
import { Avatar } from "../primitives";
import { X, MessageSquare, UserPlus, Plus, Pencil, Link2 } from "lucide-react";

const PLACEHOLDER_WIDGETS = [
  "Favorite game",
  "Games I like",
  "Games in rotation",
  "Want to play",
];

export function ProfileModal({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { me, customStatus, myStatus } = useDiscordApp();
  const router = useRouter();
  const isMe = userId === "me" || userId === me?.id;
  const display = isMe && me ? { ...me, status: myStatus, activity: customStatus || me.activity } : getUser(userId);
  const [tab, setTab] = useState<"board" | "activity" | "wishlist">("board");
  const [note, setNote] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);
  const [widgets, setWidgets] = useState<{ id: string; title: string; type: string }[]>([]);
  const [bioDraft, setBioDraft] = useState(display.bio ?? "");
  const [savingBio, setSavingBio] = useState(false);

  const targetId = isMe ? (me?.id ?? userId) : display.id;
  const username = display.tag?.label ?? display.name.toLowerCase().replace(/\s+/g, "");

  useEffect(() => {
    if (isMe) return;
    void fetch(`/api/v1/users/me/notes/${userId}`)
      .then((r) => r.json())
      .then((j) => setNote(j.data?.note ?? ""))
      .catch(() => undefined);
  }, [userId, isMe]);

  useEffect(() => {
    if (!targetId || targetId === "me") return;
    void fetch(`/api/v1/users/${targetId}/widgets`)
      .then((r) => r.json())
      .then((j) => setWidgets(j.data ?? []))
      .catch(() => undefined);
  }, [targetId]);

  useEffect(() => {
    setBioDraft(display.bio ?? "");
  }, [display.bio]);

  const addWidget = async (title: string) => {
    if (!isMe) return;
    const res = await fetch("/api/v1/users/me/widgets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "custom", title, payload: {} }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) setWidgets((w) => [...w, json.data]);
  };

  const saveNote = async () => {
    const res = await fetch(`/api/v1/users/me/notes/${userId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note }),
    });
    if (res.ok) {
      setNoteSaved(true);
      window.setTimeout(() => setNoteSaved(false), 1500);
    }
  };

  const saveBio = async () => {
    if (!isMe) return;
    setSavingBio(true);
    await fetch("/api/v1/users/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bio: bioDraft || null }),
    });
    setSavingBio(false);
  };

  const message = async () => {
    try {
      const id = display.id === "me" ? (me?.id ?? userId) : display.id;
      const dmId = await openOrCreateDm(id);
      onClose();
      router.push(`/channels/@me/${dmId}`);
    } catch {
      /* ignore */
    }
  };

  const ProfileCard = (
    <div className="overflow-hidden rounded-[12px] bg-[#111214]">
      <div
        className="h-[120px]"
        style={{ backgroundColor: display.banner ?? display.color ?? "#1e1f22" }}
      />
      <div className="relative px-4 pb-4">
        <div className="-mt-12 flex items-end gap-2">
          <div className="rounded-full border-[6px] border-[#111214]">
            <Avatar
              src={display.avatar}
              alt={display.name}
              size={80}
              status={display.status}
              ring="#111214"
            />
          </div>
          {(display.activity || customStatus) && (
            <div className="mb-2 max-w-[160px] rounded-[12px] bg-[#2b2d31] px-2.5 py-1.5 text-[12px] text-dc-normal">
              {isMe ? customStatus || display.activity : display.activity}
            </div>
          )}
        </div>
        <h2
          className="mt-3 text-[24px] leading-7 font-extrabold tracking-wide text-dc-header uppercase italic"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {display.name}
        </h2>
        <p className="mt-1 text-[14px] text-dc-muted">
          {username}
          {isMe ? (
            <>
              {" · "}
              <Link href="/settings/profiles" className="text-dc-link hover:underline" onClick={onClose}>
                Add pronouns
              </Link>
            </>
          ) : null}
        </p>

        {!isMe ? (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => void message()}
              className="flex h-9 flex-1 items-center justify-center gap-2 rounded-[3px] bg-dc-blurple text-[14px] font-medium text-white hover:bg-dc-blurple-hover"
            >
              <MessageSquare className="h-4 w-4" /> Message
            </button>
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-[3px] bg-[#4e5058] text-white hover:bg-[#6d6f78]"
            >
              <UserPlus className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <Link
            href="/settings/profiles"
            onClick={onClose}
            className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-[3px] bg-[#4e5058] text-[14px] font-medium text-white hover:bg-[#6d6f78]"
          >
            <Pencil className="h-4 w-4" /> Edit Profile
          </Link>
        )}

        <div className="mt-4 space-y-3 text-[14px]">
          <div>
            <p className="text-[12px] font-bold text-dc-header uppercase">About Me</p>
            {isMe ? (
              <textarea
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
                onBlur={() => void saveBio()}
                maxLength={190}
                rows={3}
                placeholder="What's your villain origin story?"
                className="mt-1 w-full rounded-[4px] bg-[#2b2d31] px-2 py-1.5 text-[13px] text-dc-normal outline-none"
              />
            ) : (
              <p className="mt-1 text-dc-normal">{display.bio || "No bio yet."}</p>
            )}
            {savingBio ? <p className="mt-1 text-[11px] text-dc-muted">Saving…</p> : null}
          </div>
          {display.memberSince ? (
            <div>
              <p className="text-[12px] font-bold text-dc-header uppercase">Member Since</p>
              <p className="mt-1 text-dc-normal">{display.memberSince}</p>
            </div>
          ) : null}
          {!isMe ? (
            <div>
              <p className="text-[12px] font-bold text-dc-header uppercase">
                Note (only visible to you)
              </p>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onBlur={() => void saveNote()}
                maxLength={256}
                rows={2}
                placeholder="Click to add a note"
                className="mt-1 w-full rounded-[4px] bg-[#2b2d31] px-2 py-1.5 text-[13px] text-dc-normal outline-none"
              />
              {noteSaved ? <p className="mt-1 text-[12px] text-dc-green">Saved</p> : null}
            </div>
          ) : (
            <div>
              <p className="text-[12px] font-bold text-dc-header uppercase">Connections</p>
              <button
                type="button"
                className="mt-2 flex items-center gap-1 text-[13px] text-dc-link hover:underline"
              >
                <Link2 className="h-3.5 w-3.5" /> Add Connection
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="relative flex h-[min(720px,92vh)] w-full max-w-[1100px] overflow-hidden rounded-[12px] bg-[#1e1f22] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 text-dc-muted hover:text-dc-header"
        >
          <X className="h-6 w-6" />
        </button>

        {isMe ? (
          <aside className="dc-scroll hidden w-[240px] shrink-0 overflow-y-auto border-r border-black/40 bg-[#2b2d31] p-4 lg:block">
            <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
              Main Profile
            </p>
            <div className="mt-4 space-y-4">
              <div>
                <p className="mb-2 text-[12px] font-bold text-dc-muted uppercase">Avatar</p>
                <div className="flex items-center gap-2">
                  <Avatar src={display.avatar} alt={display.name} size={48} status={myStatus} />
                  <Link
                    href="/settings/profiles"
                    onClick={onClose}
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1e1f22] text-dc-muted hover:text-dc-header"
                  >
                    <Plus className="h-5 w-5" />
                  </Link>
                </div>
              </div>
              <div>
                <p className="mb-2 text-[12px] font-bold text-dc-muted uppercase">Banner Color</p>
                <div
                  className="h-12 rounded-[8px] border border-black/30"
                  style={{ backgroundColor: display.banner ?? display.color ?? "#1e1f22" }}
                />
              </div>
              <div>
                <p className="mb-2 text-[12px] font-bold text-dc-muted uppercase">Display Name Style</p>
                <p
                  className="truncate text-[18px] font-extrabold tracking-wide text-dc-header uppercase italic"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {display.name}
                </p>
              </div>
              <div className="rounded-[8px] bg-gradient-to-r from-[#5865f2] via-[#9b59b6] to-[#eb459e] p-[1px]">
                <div className="rounded-[7px] bg-[#2b2d31] p-3">
                  <p className="text-[13px] font-semibold text-dc-header">
                    Level up your look, only with Nitro.
                  </p>
                  <Link
                    href="/channels/nitro"
                    onClick={onClose}
                    className="mt-2 flex h-8 items-center justify-center rounded-[3px] bg-white text-[13px] font-semibold text-[#2b2d31]"
                  >
                    Get Nitro
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        ) : null}

        <div className="dc-scroll w-[320px] shrink-0 overflow-y-auto border-r border-black/40 bg-[#2b2d31] p-4">
          {ProfileCard}
        </div>

        <main className="dc-scroll flex min-w-0 flex-1 flex-col overflow-y-auto bg-[#313338] p-6">
          <div className="flex gap-6 border-b border-dc-divider">
            {(["board", "activity", "wishlist"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`pb-3 text-[16px] font-semibold capitalize ${tab === t ? "border-b-2 border-white text-dc-header" : "text-dc-muted hover:text-dc-header"}`}
              >
                {t}
              </button>
            ))}
          </div>
          {tab === "board" && (
            <div className="mt-6">
              <h3 className="text-[20px] font-bold text-dc-header">
                {isMe ? "Customize your profile with Widgets" : "Profile Widgets"}
              </h3>
              <p className="mt-1 text-[14px] text-dc-muted">
                {isMe
                  ? "Choose from our library of Widgets to share more about yourself."
                  : "Widgets on this profile."}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {widgets.map((w) => (
                  <div
                    key={w.id}
                    className="relative flex h-[120px] flex-col justify-end overflow-hidden rounded-[8px] bg-[#2b2d31] p-3"
                  >
                    <Link2 className="absolute top-2 right-2 h-4 w-4 text-dc-muted" />
                    <span className="text-[14px] font-medium text-dc-header">{w.title}</span>
                    <span className="text-[12px] text-dc-muted">{w.type}</span>
                  </div>
                ))}
                {isMe
                  ? PLACEHOLDER_WIDGETS.map((label) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => void addWidget(label)}
                        className="flex h-[120px] flex-col items-center justify-center gap-2 rounded-[8px] border border-dashed border-dc-divider bg-[#2b2d31]/40 text-dc-muted hover:bg-dc-modifier-hover"
                      >
                        <Plus className="h-8 w-8" />
                        <span className="text-[14px] font-medium">{label}</span>
                      </button>
                    ))
                  : null}
              </div>
            </div>
          )}
          {tab === "activity" && (
            <div className="mt-8 text-center text-dc-muted">
              <p className="text-[16px]">No recent activity to show.</p>
            </div>
          )}
          {tab === "wishlist" && (
            <div className="mt-8 text-center text-dc-muted">
              <p className="text-[16px]">Wishlist is empty.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
