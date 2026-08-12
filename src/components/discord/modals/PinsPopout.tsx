import { X } from "lucide-react";
import { getUser } from "@/lib/discord-data";

export function PinsPopout({ onClose }: { onClose: () => void }) {
  const pins = [
    { id: "1", authorId: "carl", text: "Discord Verification (Required)", time: "Yesterday" },
    { id: "2", authorId: "dev", text: "Welcome to Design & Code!", time: "Mar 4" },
  ];
  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40 p-4 pt-16" onClick={onClose}>
      <div
        className="h-fit w-[420px] overflow-hidden rounded-[8px] bg-[#313338] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-dc-divider px-4 py-3">
          <h3 className="text-[16px] font-semibold text-dc-header">Pinned Messages</h3>
          <button type="button" onClick={onClose}>
            <X className="h-5 w-5 text-dc-muted" />
          </button>
        </div>
        <div className="max-h-[420px] overflow-y-auto p-2">
          {pins.map((p) => {
            const u = getUser(p.authorId);
            return (
              <div key={p.id} className="mb-2 rounded-[4px] bg-[#2b2d31] p-3">
                <div className="flex items-center gap-2">
                  <img src={u.avatar} alt="" className="h-6 w-6 rounded-full" />
                  <span className="text-[14px] font-semibold text-dc-header">{u.name}</span>
                  <span className="text-[12px] text-dc-muted">{p.time}</span>
                </div>
                <p className="mt-1 text-[14px] text-dc-normal">{p.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function InboxPopout({ onClose }: { onClose: () => void }) {
  const items = [
    { title: "Mention in #doubts", body: "@VIXITRI can you help with this?", time: "2h" },
    { title: "Friend request", body: "Marek sent you a friend request", time: "1d" },
    { title: "Server boost", body: "Someone boosted 100xSchool Bootcamp", time: "3d" },
  ];
  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40 p-4 pt-10" onClick={onClose}>
      <div
        className="w-[420px] overflow-hidden rounded-[8px] bg-[#313338] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-dc-divider px-4 py-3">
          <h3 className="text-[16px] font-semibold text-dc-header">Inbox</h3>
          <button type="button" onClick={onClose}>
            <X className="h-5 w-5 text-dc-muted" />
          </button>
        </div>
        <div className="flex gap-2 border-b border-dc-divider px-4 py-2 text-[14px]">
          {["For You", "Unreads", "Mentions"].map((t, i) => (
            <button
              key={t}
              type="button"
              className={`rounded-full px-3 py-1 ${i === 0 ? "bg-dc-modifier-selected text-dc-header" : "text-dc-muted"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="max-h-[400px] overflow-y-auto">
          {items.map((it) => (
            <button
              key={it.title}
              type="button"
              className="flex w-full flex-col border-b border-dc-divider px-4 py-3 text-left hover:bg-dc-modifier-hover"
            >
              <span className="flex justify-between text-[14px] font-semibold text-dc-header">
                {it.title}
                <span className="font-normal text-dc-muted">{it.time}</span>
              </span>
              <span className="text-[13px] text-dc-muted">{it.body}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ThreadsPanel({ onClose }: { onClose: () => void }) {
  const threads = [
    { title: "How do I verify?", replies: 12, active: "2h ago" },
    { title: "Project pairing for week 3", replies: 5, active: "Yesterday" },
    { title: "Deployment help", replies: 8, active: "3 days ago" },
  ];
  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40" onClick={onClose}>
      <div
        className="flex h-full w-[420px] flex-col bg-[#313338] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-dc-divider px-4 py-3">
          <h3 className="text-[16px] font-semibold text-dc-header">Threads</h3>
          <button type="button" onClick={onClose}>
            <X className="h-5 w-5 text-dc-muted" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {threads.map((t) => (
            <button
              key={t.title}
              type="button"
              className="mb-1 w-full rounded-[4px] px-3 py-2 text-left hover:bg-dc-modifier-hover"
            >
              <p className="text-[15px] font-semibold text-dc-header">{t.title}</p>
              <p className="text-[12px] text-dc-muted">
                {t.replies} replies · {t.active}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SearchPopout({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-black/40 p-4 pt-14" onClick={onClose}>
      <div
        className="w-[420px] rounded-[8px] bg-[#313338] p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          autoFocus
          placeholder="Search"
          className="h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-[16px] outline-none"
        />
        <p className="mt-3 text-[12px] font-bold text-dc-muted uppercase">Search Options</p>
        <div className="mt-2 space-y-1 text-[14px] text-dc-normal">
          {["from:", "mentions:", "has: link", "has: embed", "before:", "during:"].map((f) => (
            <button
              key={f}
              type="button"
              className="block w-full rounded-[4px] px-2 py-1.5 text-left hover:bg-dc-modifier-hover"
            >
              {f}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
