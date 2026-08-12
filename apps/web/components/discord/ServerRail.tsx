import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";

import { useDiscordApp } from "@/lib/discord-app-context";
import { cn } from "@/lib/utils";
import { serverIconGradient } from "@/features/servers/visualDefaults";
import { Plus, Compass, Download } from "lucide-react";

function Tooltip({ label }: { label: string }) {
  return (
    <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-[5px] bg-dc-tooltip px-2.5 py-2 text-[14px] leading-[1.1] font-semibold text-dc-header shadow-[0_8px_16px_rgba(0,0,0,0.24)] group-hover:block">
      {label}
    </span>
  );
}

function Pillbar({ state }: { state: "none" | "unread" | "active" }) {
  return (
    <span
      className="absolute -left-3 w-1 rounded-r-[4px] bg-white transition-all duration-200"
      style={{
        height: state === "active" ? 40 : state === "unread" ? 8 : 0,
        opacity: state === "none" ? 0 : 1,
      }}
    />
  );
}

export function ServerRail() {
  const { servers, serversLoading, openModal } = useDiscordApp();
  const router = useRouter();
  const pathname = usePathname();
  const isHome =
    pathname.startsWith("/channels/@me") ||
    pathname.startsWith("/channels/nitro") ||
    pathname.startsWith("/channels/shop") ||
    pathname.startsWith("/channels/quests");
  const isDiscover = pathname.startsWith("/discover");

  const activeServerId = (() => {
    const m = pathname.match(/^\/channels\/([^/]+)/);
    if (!m) return null;
    const id = m[1]!;
    if (id === "@me" || id === "nitro" || id === "shop" || id === "quests") return null;
    return id;
  })();

  return (
    <nav className="dc-scroll flex w-[72px] shrink-0 flex-col items-center gap-2 overflow-y-auto bg-dc-rail py-3">
      <div className="group relative flex items-center">
        <Pillbar state={isHome ? "active" : "unread"} />
        <Link
          href="/channels/@me"
          className={cn(
            "flex h-12 w-12 items-center justify-center overflow-hidden transition-all duration-200",
            isHome
              ? "rounded-2xl bg-dc-blurple"
              : "rounded-3xl bg-dc-sidebar hover:rounded-2xl hover:bg-dc-blurple",
          )}
        >
          <svg viewBox="0 0 28 20" className="h-[28px] w-[28px] fill-white">
            <path d="M23.0212 1.67671C21.3107 0.879656 19.5079 0.318965 17.6584 0C17.4062 0.461838 17.1749 0.934918 16.9708 1.4184C15.003 1.12145 12.9974 1.12145 11.0283 1.4184C10.819 0.934918 10.5936 0.461838 10.3369 0C8.48454 0.318965 6.68105 0.882696 4.96961 1.68537C1.56784 6.77135 0.649832 11.7313 1.11244 16.615C3.10102 18.1207 5.32363 19.2691 7.68979 20C8.22255 19.2751 8.69335 18.5087 9.09693 17.7113C8.34122 17.4258 7.6116 17.0722 6.91695 16.6557C7.10093 16.5209 7.28001 16.3838 7.4534 16.2467C11.5286 18.1994 16.2612 18.1994 20.3382 16.2467C20.5152 16.3948 20.6934 16.5319 20.8737 16.6557C20.1782 17.0729 19.4468 17.4278 18.6902 17.7145C19.0938 18.5085 19.5641 19.2752 20.0951 20C22.4643 19.2721 24.6889 18.1247 26.6778 16.6194C27.2203 10.9591 25.7612 6.04572 23.0212 1.67671ZM9.6817 13.6116C8.39942 13.6116 7.34065 12.4144 7.34065 10.9434C7.34065 9.47237 8.36248 8.26476 9.67765 8.26476C10.9928 8.26476 12.0446 9.47237 12.0223 10.9434C11.9999 12.4144 10.9887 13.6116 9.6817 13.6116ZM18.3199 13.6116C17.0361 13.6116 15.9807 12.4144 15.9807 10.9434C15.9807 9.47237 17.0025 8.26476 18.3199 8.26476C19.6372 8.26476 20.6807 9.47237 20.6584 10.9434C20.636 12.4144 19.6269 13.6116 18.3199 13.6116Z" />
          </svg>
        </Link>
        <Tooltip label="Direct Messages" />
      </div>

      <div className="my-0.5 h-0.5 w-8 rounded-[1px] bg-dc-divider" />

      {serversLoading && !servers.length
        ? [0, 1].map((i) => (
            <div
              key={i}
              className="h-12 w-12 animate-pulse rounded-3xl bg-dc-sidebar"
              aria-hidden
            />
          ))
        : null}

      {servers.map((s) => {
        const active = activeServerId === s.id;
        const firstChannel =
          s.groups.flatMap((g) => g.channels).find((c) => c.kind !== "voice")?.id ??
          s.groups[0]?.channels[0]?.id ??
          "general";
        return (
          <div key={s.id} className="group relative flex items-center">
            <Pillbar state={active ? "active" : s.badge ? "unread" : "none"} />
            <Link
              href={`/channels/${s.id}/${firstChannel}`}
              className={cn(
                "relative flex h-12 w-12 items-center justify-center overflow-hidden text-[14px] leading-[1.2] font-bold text-white transition-all duration-200",
                active ? "rounded-2xl" : "rounded-3xl hover:rounded-2xl",
              )}
              style={
                s.icon
                  ? { backgroundColor: "transparent" }
                  : { background: serverIconGradient(s.id) }
              }
            >
              {s.icon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.icon} alt={s.name} className="h-full w-full object-cover" />
              ) : (
                s.short
              )}
            </Link>
            {!!s.badge && (
              <span className="pointer-events-none absolute -right-1 -bottom-0.5">
                <span className="flex items-center justify-center rounded-lg border-[3px] border-dc-rail bg-dc-red px-1 py-px text-[12px] leading-none font-bold text-white">
                  {s.badge}
                </span>
              </span>
            )}
            <Tooltip label={s.name} />
          </div>
        );
      })}

      <div className="group relative flex items-center">
        <button
          type="button"
          onClick={() => openModal("create-server")}
          className="flex h-12 w-12 items-center justify-center rounded-3xl bg-dc-sidebar text-dc-green transition-all duration-200 hover:rounded-2xl hover:bg-dc-green hover:text-white"
        >
          <Plus className="h-6 w-6" strokeWidth={2} />
        </button>
        <Tooltip label="Add a Server" />
      </div>
      <div className="group relative flex items-center">
        <Pillbar state={isDiscover ? "active" : "none"} />
        <button
          type="button"
          onClick={() => router.push("/discover")}
          className={cn(
            "flex h-12 w-12 items-center justify-center text-dc-green transition-all duration-200 hover:rounded-2xl hover:bg-dc-green hover:text-white",
            isDiscover ? "rounded-2xl bg-dc-green text-white" : "rounded-3xl bg-dc-sidebar",
          )}
        >
          <Compass className="h-6 w-6" strokeWidth={2} />
        </button>
        <Tooltip label="Discover" />
      </div>

      <div className="my-0.5 h-0.5 w-8 rounded-[1px] bg-dc-divider" />

      <div className="group relative flex items-center">
        <button
          type="button"
          className="flex h-12 w-12 items-center justify-center rounded-3xl bg-dc-sidebar text-dc-green transition-all duration-200 hover:rounded-2xl hover:bg-dc-green hover:text-white"
          title="Download Apps"
        >
          <Download className="h-6 w-6" strokeWidth={2} />
        </button>
        <Tooltip label="Download Apps" />
      </div>
    </nav>
  );
}
