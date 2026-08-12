import { useMemo, useState } from "react";
import { discoverServers } from "@/lib/mock/discover";
import { Search, Users } from "lucide-react";

export function DiscoverPage() {
  const [q, setQ] = useState("");
  const list = useMemo(
    () =>
      discoverServers.filter(
        (s) =>
          s.name.toLowerCase().includes(q.toLowerCase()) ||
          s.tags.some((t) => t.toLowerCase().includes(q.toLowerCase())),
      ),
    [q],
  );

  return (
    <div className="dc-scroll flex min-w-0 flex-1 flex-col overflow-y-auto bg-dc-chat">
      <div className="bg-gradient-to-b from-[#5865f2] to-dc-chat px-8 pt-10 pb-8">
        <h1 className="text-[32px] font-bold text-white">Find your community on Discord</h1>
        <p className="mt-2 text-white/90">From gaming to music to learning — there&apos;s a place for you.</p>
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
      <div className="grid gap-4 px-8 py-6 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((s) => (
          <article key={s.id} className="overflow-hidden rounded-[8px] bg-[#2b2d31]">
            <div className="h-24" style={{ background: s.banner }} />
            <div className="relative px-4 pt-8 pb-4">
              <img
                src={s.icon}
                alt=""
                className="absolute -top-6 left-4 h-12 w-12 rounded-[12px] border-4 border-[#2b2d31]"
              />
              <h3 className="text-[16px] font-bold text-dc-header">{s.name}</h3>
              <p className="mt-1 line-clamp-2 text-[14px] text-dc-muted">{s.description}</p>
              <div className="mt-3 flex items-center gap-3 text-[12px] text-dc-muted">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-dc-green" /> {s.online} Online
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" /> {s.members} Members
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {s.tags.map((t) => (
                  <span key={t} className="rounded-full bg-dc-rail px-2 py-0.5 text-[11px] text-dc-muted">
                    {t}
                  </span>
                ))}
              </div>
              <button
                type="button"
                className="mt-4 h-9 w-full rounded-[3px] bg-dc-blurple text-[14px] font-medium text-white hover:bg-dc-blurple-hover"
              >
                Join Server
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
