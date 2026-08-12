import { useState } from "react";
import { getUser } from "@/lib/discord-data";
import { profileWidgets } from "@/lib/mock/pickers";
import { Avatar } from "../primitives";
import { X, MessageSquare, UserPlus, ExternalLink, Plus, Link2 } from "lucide-react";

export function ProfileModal({ userId, onClose }: { userId: string; onClose: () => void }) {
  const u = getUser(userId);
  const [tab, setTab] = useState<"board" | "activity" | "wishlist">("board");
  const isMe = userId === "me";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="relative flex h-[min(680px,90vh)] w-full max-w-[920px] overflow-hidden rounded-[12px] bg-[#1e1f22] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 text-dc-muted hover:text-dc-header"
        >
          <X className="h-6 w-6" />
        </button>

        <aside className="dc-scroll flex w-[300px] shrink-0 flex-col overflow-y-auto border-r border-black/40 bg-[#111214]">
          <div className="relative h-[120px]" style={{ backgroundColor: u.banner ?? "#000" }} />
          <div className="relative px-4 pb-4">
            <div className="-mt-12 flex items-end gap-2">
              <div className="rounded-full border-[6px] border-[#111214]">
                <Avatar src={u.avatar} alt={u.name} size={80} status={u.status} ring="#111214" />
              </div>
              {u.activity && (
                <div className="mb-2 max-w-[140px] rounded-[8px] bg-[#2b2d31] px-2 py-1 text-[12px] text-dc-normal">
                  {u.activity}
                </div>
              )}
            </div>
            <h2 className="mt-3 text-[24px] font-bold text-dc-header">{u.name}</h2>
            <p className="mt-1 text-[14px] text-dc-muted">
              {userId === "me" ? "vixietri" : userId}
              {isMe && (
                <button type="button" className="ml-2 text-dc-link hover:underline">
                  Add pronouns
                </button>
              )}
              <span className="ml-2 inline-flex items-center gap-1 rounded-[4px] bg-[#3f4147] px-1.5 py-0.5 text-[10px] font-bold text-[#f0b232]">
                👑 KING
              </span>
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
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
            <div className="mt-4 space-y-3 text-[14px]">
              <div>
                <p className="text-[12px] font-bold text-dc-header uppercase">Your vibe in five words</p>
                <p className="mt-1 text-dc-muted">Click to add a vibe</p>
              </div>
              <div>
                <p className="text-[12px] font-bold text-dc-header uppercase">Member Since</p>
                <p className="mt-1 text-dc-normal">{u.memberSince ?? "Sep 4, 2024"}</p>
              </div>
              <div>
                <p className="text-[12px] font-bold text-dc-header uppercase">Connections</p>
                <div className="mt-2 space-y-2">
                  <div className="flex items-center gap-2 rounded-[4px] bg-[#2b2d31] px-2 py-1.5">
                    <span>📺</span>
                    <span className="flex-1">Crunchyroll</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-[4px] bg-[#2b2d31] px-2 py-1.5">
                    <span>🎧</span>
                    <span className="flex-1">Spotify · Jenin</span>
                    <ExternalLink className="h-3.5 w-3.5 text-dc-muted" />
                  </div>
                  <button type="button" className="text-[13px] text-dc-link hover:underline">
                    + Add Connection
                  </button>
                </div>
              </div>
              <div>
                <p className="text-[12px] font-bold text-dc-header uppercase">
                  Note (only visible to you)
                </p>
                <p className="mt-1 text-dc-muted">Click to add a note</p>
              </div>
            </div>
          </div>
        </aside>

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
              <h3 className="text-[20px] font-bold text-dc-header">Customize your profile with Widgets</h3>
              <p className="mt-1 text-[14px] text-dc-muted">
                Choose from our library of Widgets to share more about yourself and your interests
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {profileWidgets.map((w) => (
                  <div
                    key={w.id}
                    className="relative h-[120px] overflow-hidden rounded-[8px] bg-[#2b2d31]"
                    style={{
                      backgroundImage: `linear-gradient(to top, rgba(0,0,0,.7), transparent), url(${w.image})`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                  >
                    <div className="absolute right-2 bottom-2 left-2 flex items-center gap-1 text-[14px] font-semibold text-white">
                      <Link2 className="h-3.5 w-3.5" />
                      {w.title}
                    </div>
                  </div>
                ))}
                {["Favorite game", "Games I like", "Games in rotation"].map((label) => (
                  <button
                    key={label}
                    type="button"
                    className="flex h-[120px] flex-col items-center justify-center gap-2 rounded-[8px] border border-dashed border-dc-divider bg-[#2b2d31]/40 text-dc-muted hover:bg-[#2b2d31]"
                  >
                    <Plus className="h-8 w-8" />
                    <span className="text-[14px] font-medium">{label}</span>
                  </button>
                ))}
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
              <p className="text-[16px]">Wishlist is empty. Add games from the Shop.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
