"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

export function NitroPage() {
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/v1/users/me/entitlements");
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        const list = (json.data ?? []) as { sku: string }[];
        setActive(list.some((e) => e.sku.startsWith("nitro")));
      }
    })();
  }, []);

  const claim = async () => {
    setLoading(true);
    setMessage(null);
    const res = await fetch("/api/v1/users/me/nitro/claim", { method: "POST" });
    const json = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setMessage(json.error?.message ?? "Claim failed");
      return;
    }
    setActive(true);
    setMessage("Nitro unlocked — free forever on this project.");
  };

  return (
    <div className="dc-scroll flex-1 overflow-y-auto bg-dc-chat">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#5865f2] via-[#7c3aed] to-[#eb459e] px-8 py-16 text-center">
        <Sparkles className="mx-auto h-12 w-12 text-white" />
        <h1 className="mt-4 text-[40px] font-bold text-white">
          {active ? "Nitro is active" : "Unlock Nitro — free"}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-[16px] text-white/90">
          {active
            ? "You have free Nitro entitlements on this Discord replica (no payment)."
            : "No Stripe — claim free Nitro to unlock larger uploads and custom emoji perks."}
        </p>
        {!active ? (
          <button
            type="button"
            disabled={loading}
            onClick={() => void claim()}
            className="mt-6 h-11 rounded-full bg-white px-8 text-[16px] font-semibold text-[#5865f2] disabled:opacity-60"
          >
            {loading ? "Claiming…" : "Claim free Nitro"}
          </button>
        ) : null}
        {message ? <p className="mt-4 text-[14px] text-white">{message}</p> : null}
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
    { name: "Avatar Deco", price: "$2.99", color: "#57f287" },
    { name: "Nameplate", price: "$3.99", color: "#fee75c" },
  ];
  return (
    <div className="dc-scroll flex-1 overflow-y-auto bg-dc-chat p-8">
      <h1 className="text-[32px] font-bold text-dc-header">Shop</h1>
      <p className="mt-2 text-dc-muted">Cosmetic shells — billing not enabled.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {items.map((i) => (
          <div key={i.name} className="rounded-[8px] bg-[#2b2d31] p-4">
            <div className="mb-3 h-24 rounded" style={{ background: i.color }} />
            <h3 className="font-bold text-dc-header">{i.name}</h3>
            <p className="text-dc-muted">{i.price}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function QuestsPage() {
  return (
    <div className="dc-scroll flex-1 overflow-y-auto bg-dc-chat p-8">
      <h1 className="text-[32px] font-bold text-dc-header">Quests</h1>
      <p className="mt-4 text-dc-muted">Quests UI shell — no quest backend yet.</p>
    </div>
  );
}
