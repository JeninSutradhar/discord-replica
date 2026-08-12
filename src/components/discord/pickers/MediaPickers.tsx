import { emojiCategories, gifLibrary, stickerLibrary } from "@/lib/mock/pickers";
import { useDiscordApp } from "@/lib/discord-app-context";
import { X, Search } from "lucide-react";
import { useState } from "react";

function PickerShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 p-6" onClick={onClose}>
      <div
        className="mb-16 w-full max-w-[440px] overflow-hidden rounded-[8px] bg-[#2b2d31] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-dc-divider px-3 py-2">
          <span className="text-[14px] font-semibold text-dc-header">{title}</span>
          <button type="button" onClick={onClose} className="text-dc-muted hover:text-dc-header">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmojiPicker({ onClose }: { onClose: () => void }) {
  const { sendMessage } = useDiscordApp();
  const [q, setQ] = useState("");
  return (
    <PickerShell title="Emoji" onClose={onClose}>
      <div className="flex items-center gap-2 border-b border-dc-divider px-3 py-2">
        <Search className="h-4 w-4 text-dc-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Find the perfect emoji"
          className="flex-1 bg-transparent text-[14px] outline-none"
        />
      </div>
      <div className="dc-scroll max-h-[320px] overflow-y-auto p-3">
        {emojiCategories.map((cat) => (
          <div key={cat.name} className="mb-3">
            <p className="mb-1 text-[12px] font-bold text-dc-muted uppercase">{cat.name}</p>
            <div className="grid grid-cols-8 gap-1">
              {cat.emojis
                .filter((e) => !q || e.includes(q))
                .map((e) => (
                  <button
                    key={e}
                    type="button"
                    className="flex h-9 w-9 items-center justify-center rounded-[4px] text-[22px] hover:bg-dc-modifier-hover"
                    onClick={() => {
                      sendMessage("composer-insert", e);
                      onClose();
                    }}
                  >
                    {e}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
    </PickerShell>
  );
}

export function GifPicker({ onClose }: { onClose: () => void }) {
  const { sendMessage } = useDiscordApp();
  return (
    <PickerShell title="GIFs" onClose={onClose}>
      <div className="dc-scroll grid max-h-[360px] grid-cols-2 gap-2 overflow-y-auto p-3">
        {gifLibrary.map((g) => (
          <button
            key={g.id}
            type="button"
            className="overflow-hidden rounded-[4px] bg-black/30"
            onClick={() => {
              sendMessage("composer-insert", g.url);
              onClose();
            }}
          >
            <img src={g.url} alt={g.label} className="h-28 w-full object-cover" />
          </button>
        ))}
      </div>
    </PickerShell>
  );
}

export function StickerPicker({ onClose }: { onClose: () => void }) {
  const { sendMessage } = useDiscordApp();
  return (
    <PickerShell title="Stickers" onClose={onClose}>
      <div className="grid grid-cols-3 gap-2 p-3">
        {stickerLibrary.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              sendMessage("composer-insert", s.emoji);
              onClose();
            }}
            className="flex h-24 flex-col items-center justify-center gap-1 rounded-[8px] bg-[#1e1f22] hover:bg-dc-modifier-hover"
          >
            <span className="text-[36px]">{s.emoji}</span>
            <span className="text-[11px] text-dc-muted">{s.label}</span>
          </button>
        ))}
      </div>
    </PickerShell>
  );
}
