import { Sparkles } from "lucide-react";

export function NitroPage() {
  return (
    <div className="dc-scroll flex-1 overflow-y-auto bg-dc-chat">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#5865f2] via-[#7c3aed] to-[#eb459e] px-8 py-16 text-center">
        <Sparkles className="mx-auto h-12 w-12 text-white" />
        <h1 className="mt-4 text-[40px] font-bold text-white">Unleash more fun with Nitro</h1>
        <p className="mx-auto mt-3 max-w-xl text-[16px] text-white/90">
          Plans start at $2.99/month. Customize your avatar, share huge files, and unlock exclusive perks.
        </p>
        <button
          type="button"
          className="mt-6 h-11 rounded-full bg-white px-8 text-[16px] font-semibold text-[#5865f2]"
        >
          Subscribe
        </button>
      </div>
      <div className="grid gap-4 p-8 md:grid-cols-3">
        {[
          ["50MB uploads", "Upload larger files and share in HD"],
          ["Custom emoji", "Use custom emoji everywhere"],
          ["HD streaming", "Stream in 1080p and beyond"],
          ["Profile themes", "Style your profile your way"],
          ["Server boosts", "2 Free Boosts included"],
          ["Super Reactions", "Animate the conversation"],
        ].map(([t, d]) => (
          <div key={t} className="rounded-[8px] bg-[#2b2d31] p-4">
            <h3 className="text-[18px] font-bold text-dc-header">{t}</h3>
            <p className="mt-2 text-[14px] text-dc-muted">{d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ShopPage() {
  const items = [
    { name: "Orbs Pack", price: "$4.99", color: "#5865f2" },
    { name: "Avatar Decoration", price: "$5.99", color: "#eb459e" },
    { name: "Nameplates", price: "$3.99", color: "#23a55a" },
    { name: "Profile Effects", price: "$7.99", color: "#f0b232" },
  ];
  return (
    <div className="dc-scroll flex-1 overflow-y-auto bg-dc-chat p-6">
      <h1 className="text-[24px] font-bold text-dc-header">Discord Shop</h1>
      <p className="mt-1 text-dc-muted">Collectibles, avatar decorations, and more.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((it) => (
          <div key={it.name} className="overflow-hidden rounded-[8px] bg-[#2b2d31]">
            <div className="h-32" style={{ background: it.color }} />
            <div className="p-3">
              <h3 className="font-semibold text-dc-header">{it.name}</h3>
              <p className="mt-1 text-dc-muted">{it.price}</p>
              <button
                type="button"
                className="mt-3 h-8 w-full rounded-[3px] bg-dc-blurple text-[14px] font-medium text-white"
              >
                Gift
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function QuestsPage() {
  const quests = [
    { title: "Play Marvel Rivals", reward: "Orbs + Avatar Decoration", progress: 40 },
    { title: "Stream for 15 minutes", reward: "Quest Reward Bundle", progress: 10 },
    { title: "Send 5 messages", reward: "50 Orbs", progress: 80 },
  ];
  return (
    <div className="dc-scroll flex-1 overflow-y-auto bg-dc-chat p-6">
      <h1 className="text-[24px] font-bold text-dc-header">Quests</h1>
      <p className="mt-1 text-dc-muted">Complete quests to earn exclusive rewards.</p>
      <div className="mt-6 space-y-3">
        {quests.map((q) => (
          <div key={q.title} className="rounded-[8px] bg-[#2b2d31] p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-[18px] font-bold text-dc-header">{q.title}</h3>
                <p className="mt-1 text-[14px] text-dc-muted">Reward: {q.reward}</p>
              </div>
              <button
                type="button"
                className="h-8 shrink-0 rounded-[3px] bg-dc-blurple px-3 text-[14px] font-medium text-white"
              >
                Accept Quest
              </button>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-dc-rail">
              <div className="h-full bg-dc-blurple" style={{ width: `${q.progress}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
