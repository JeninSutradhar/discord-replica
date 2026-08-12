"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Users } from "lucide-react";
import { useDiscordApp } from "@/lib/discord-app-context";
import {
  serverBannerGradient,
  serverDefaultIconUrl,
  serverIconGradient,
  serverInitials,
} from "@/features/servers/visualDefaults";

type DiscoverServer = {
  id: string;
  name: string;
  description: string | null;
  icon_url: string | null;
  approximate_member_count: number;
};

export function DiscoverPage() {
  const [q, setQ] = useState("");
  const [servers, setServers] = useState<DiscoverServer[]>([]);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { openModal, refreshServers } = useDiscordApp();
  const router = useRouter();

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/v1/discover/servers");
      const json = await res.json().catch(() => ({}));
      setLoading(false);
      if (res.ok) setServers(json.data?.servers ?? []);
    })();
  }, []);

  const list = useMemo(() => {
    const query = q.toLowerCase();
    return servers.filter(
      (s) =>
        !query ||
        s.name.toLowerCase().includes(query) ||
        (s.description ?? "").toLowerCase().includes(query),
    );
  }, [q, servers]);

  const joinServer = async (serverId: string) => {
    setJoiningId(serverId);
    setError(null);
    try {
      const res = await fetch(`/api/v1/servers/${serverId}/join`, { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error?.message ?? "Could not join server");
        setJoiningId(null);
        return;
      }
      await refreshServers();
      const channelId = json.data?.channel_id;
      if (channelId) {
        router.push(`/channels/${serverId}/${channelId}`);
      } else {
        router.push(`/channels/${serverId}`);
      }
    } catch {
      setError("Could not join server");
      setJoiningId(null);
    }
  };

  return (
    <div className="dc-scroll flex min-w-0 flex-1 flex-col overflow-y-auto bg-dc-chat">
      <div className="bg-gradient-to-b from-[#5865f2] to-dc-chat px-8 pt-10 pb-8">
        <h1
          className="text-[32px] font-black tracking-wide text-white uppercase italic sm:text-[40px]"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Find your community on Discord
        </h1>
        <p className="mt-2 text-white/90">
          From gaming to music to learning — there&apos;s a place for you.
        </p>
        <div className="mt-6 flex max-w-xl items-center gap-2 rounded-[8px] bg-white px-3 py-2">
          <Search className="h-5 w-5 text-[#4e5058]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Explore communities"
            className="flex-1 bg-transparent text-[16px] text-[#2b2d31] outline-none"
          />
        </div>
      </div>
      {error ? (
        <p className="px-8 pt-2 text-[14px] text-dc-red">{error}</p>
      ) : null}
      <div className="grid gap-4 px-8 py-6 sm:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          <p className="col-span-full py-12 text-center text-dc-muted">Loading…</p>
        ) : !list.length ? (
          <p className="col-span-full py-12 text-center text-[16px] text-dc-muted">
            No communities to discover yet. Enable Discover in Server Settings → Overview.
          </p>
        ) : null}
        {list.map((s) => {
          const initials = serverInitials(s.name);
          const banner = serverBannerGradient(s.id);
          const iconBg = serverIconGradient(s.id);
          return (
            <article key={s.id} className="overflow-hidden rounded-[8px] bg-[#2b2d31]">
              <div className="relative h-28 overflow-hidden">
                <div className="absolute inset-0" style={{ background: banner }} />
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at 20% 30%, rgba(255,255,255,0.35), transparent 45%), radial-gradient(circle at 80% 70%, rgba(0,0,0,0.25), transparent 40%)",
                  }}
                />
              </div>
              <div className="relative px-4 pt-8 pb-4">
                {s.icon_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={s.icon_url}
                    alt=""
                    className="absolute -top-6 left-4 h-12 w-12 rounded-[12px] border-4 border-[#2b2d31] object-cover"
                  />
                ) : (
                  <div
                    className="absolute -top-6 left-4 h-12 w-12 overflow-hidden rounded-[12px] border-4 border-[#2b2d31] shadow-md"
                    style={{ background: iconBg }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={serverDefaultIconUrl(s.id)}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover opacity-55"
                    />
                    <span className="relative z-[1] flex h-full w-full items-center justify-center text-[15px] font-bold tracking-wide text-white drop-shadow">
                      {initials}
                    </span>
                  </div>
                )}
                <h3 className="text-[16px] font-bold text-dc-header">{s.name}</h3>
                <p className="mt-1 line-clamp-2 text-[14px] text-dc-muted">
                  {s.description || "A Discord community"}
                </p>
                <div className="mt-3 flex items-center gap-3 text-[12px] text-dc-muted">
                  <span className="flex items-center gap-1">
                    <Users className="h-3 w-3" /> {s.approximate_member_count} Members
                  </span>
                </div>
                <button
                  type="button"
                  disabled={joiningId === s.id}
                  onClick={() => void joinServer(s.id)}
                  className="mt-4 h-9 w-full rounded-[3px] bg-dc-blurple text-[14px] font-medium text-white hover:bg-dc-blurple-hover disabled:opacity-60"
                >
                  {joiningId === s.id ? "Joining…" : "Join Server"}
                </button>
                <button
                  type="button"
                  onClick={() => openModal("join-server")}
                  className="mt-2 w-full text-center text-[12px] text-dc-link hover:underline"
                >
                  Have an invite instead?
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
