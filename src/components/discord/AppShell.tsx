import { Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { hasSession } from "@/lib/session";
import { DiscordAppProvider, useDiscordApp } from "@/lib/discord-app-context";
import { ServerRail } from "./ServerRail";
import { Inbox, CircleQuestionMark } from "lucide-react";
import { ModalHost } from "./modals/ModalHost";
import { ServerMenu } from "./modals/ServerMenu";

function TitleBar() {
  const { servers, openModal } = useDiscordApp();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const m = pathname.match(/^\/channels\/([^/]+)/);
  const serverId = m?.[1];
  const server =
    serverId && serverId !== "@me" && !["nitro", "shop", "quests"].includes(serverId)
      ? servers.find((s) => s.id === serverId)
      : null;

  return (
    <div className="relative flex h-8 shrink-0 items-center justify-center bg-dc-rail px-4">
      <span className="flex items-center gap-2 text-[14px] leading-4 font-semibold text-dc-header">
        {server ? (
          <>
            {server.icon ? (
              <img src={server.icon} alt="" className="h-5 w-5 rounded-full" />
            ) : null}
            {server.name}
          </>
        ) : (
          <>
            <svg viewBox="0 0 28 20" className="h-4 w-5 fill-dc-header">
              <path d="M23.0212 1.67671C21.3107 0.879656 19.5079 0.318965 17.6584 0C17.4062 0.461838 17.1749 0.934918 16.9708 1.4184C15.003 1.12145 12.9974 1.12145 11.0283 1.4184C10.819 0.934918 10.5936 0.461838 10.3369 0C8.48454 0.318965 6.68105 0.882696 4.96961 1.68537C1.56784 6.77135 0.649832 11.7313 1.11244 16.615C3.10102 18.1207 5.32363 19.2691 7.68979 20C8.22255 19.2751 8.69335 18.5087 9.09693 17.7113C8.34122 17.4258 7.6116 17.0722 6.91695 16.6557C7.10093 16.5209 7.28001 16.3838 7.4534 16.2467C11.5286 18.1994 16.2612 18.1994 20.3382 16.2467C20.5152 16.3948 20.6934 16.5319 20.8737 16.6557C20.1782 17.0729 19.4468 17.4278 18.6902 17.7145C19.0938 18.5085 19.5641 19.2752 20.0951 20C22.4643 19.2721 24.6889 18.1247 26.6778 16.6194C27.2203 10.9591 25.7612 6.04572 23.0212 1.67671ZM9.6817 13.6116C8.39942 13.6116 7.34065 12.4144 7.34065 10.9434C7.34065 9.47237 8.36248 8.26476 9.67765 8.26476C10.9928 8.26476 12.0446 9.47237 12.0223 10.9434C11.9999 12.4144 10.9887 13.6116 9.6817 13.6116ZM18.3199 13.6116C17.0361 13.6116 15.9807 12.4144 15.9807 10.9434C15.9807 9.47237 17.0025 8.26476 18.3199 8.26476C19.6372 8.26476 20.6807 9.47237 20.6584 10.9434C20.636 12.4144 19.6269 13.6116 18.3199 13.6116Z" />
            </svg>
            Direct Messages
          </>
        )}
      </span>
      <span className="absolute right-4 flex items-center gap-4 text-dc-muted">
        <button type="button" onClick={() => openModal("inbox")} title="Inbox">
          <Inbox className="h-[18px] w-[18px]" strokeWidth={1.9} />
        </button>
        <a
          href="https://support.discord.com"
          target="_blank"
          rel="noreferrer"
          title="Help"
          className="hover:text-dc-header"
        >
          <CircleQuestionMark className="h-[18px] w-[18px]" strokeWidth={1.9} />
        </a>
      </span>
    </div>
  );
}

function AppChrome() {
  const navigate = useNavigate();
  const { openModal } = useDiscordApp();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isOverlay =
    pathname.startsWith("/settings") || pathname.includes("/settings/");

  useEffect(() => {
    if (!hasSession()) {
      navigate({ to: "/login" });
    }
  }, [navigate]);

  useEffect(() => {
    const onQuick = () => openModal("quick-switcher");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOverlay) {
        navigate({ to: "/channels/$serverId", params: { serverId: "@me" } });
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openModal("quick-switcher");
      }
      if ((e.metaKey || e.ctrlKey) && e.key === ",") {
        e.preventDefault();
        navigate({ to: "/settings/$section", params: { section: "account" } });
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        openModal("pins");
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        openModal("create-server");
      }
    };
    document.addEventListener("dc-open-quick-switcher", onQuick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("dc-open-quick-switcher", onQuick);
      window.removeEventListener("keydown", onKey);
    };
  }, [navigate, openModal, isOverlay]);

  useEffect(() => {
    window.location.replace("http://localhost:3001/login");
  }, []);

  if (isOverlay) {
    return (
      <>
        <Outlet />
        <ModalHost />
      </>
    );
  }

  return (
    <div
      className="flex h-screen w-full flex-col items-center justify-center gap-4 bg-dc-rail text-dc-normal"
      data-dc-app
    >
      <p className="max-w-md px-6 text-center text-[16px] text-dc-header">
        This is the in-memory Lovable prototype. The live app (Supabase + real chat) is on port 3001.
      </p>
      <a
        href="http://localhost:3001/login"
        className="rounded-[3px] bg-dc-blurple px-4 py-2 text-[14px] font-semibold text-white hover:bg-[#4752c4]"
      >
        Open localhost:3001
      </a>
    </div>
  );
}

export function AppShell() {
  return (
    <DiscordAppProvider>
      <AppChrome />
    </DiscordAppProvider>
  );
}
