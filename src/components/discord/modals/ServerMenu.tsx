import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useDiscordApp } from "@/lib/discord-app-context";

export function ServerMenu() {
  const [serverId, setServerId] = useState<string | null>(null);
  const { openInvite, openCreateChannel, servers } = useDiscordApp();
  const navigate = useNavigate();
  const server = servers.find((s) => s.id === serverId);

  useEffect(() => {
    const handler = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      setServerId(id);
    };
    document.addEventListener("dc-server-menu", handler);
    return () => document.removeEventListener("dc-server-menu", handler);
  }, []);

  if (!serverId || !server) return null;

  const items = [
    {
      label: "Invite People",
      action: () => {
        openInvite(serverId);
        setServerId(null);
      },
      accent: true,
    },
    {
      label: "Server Settings",
      action: () => {
        navigate({
          to: "/servers/$serverId/settings/$section",
          params: { serverId, section: "overview" },
        });
        setServerId(null);
      },
    },
    {
      label: "Create Channel",
      action: () => {
        openCreateChannel(serverId);
        setServerId(null);
      },
    },
    {
      label: "Create Category",
      action: () => setServerId(null),
    },
    {
      label: "Notification Settings",
      action: () => setServerId(null),
    },
    {
      label: "Privacy Settings",
      action: () => setServerId(null),
    },
    {
      label: "Edit Server Profile",
      action: () => {
        navigate({ to: "/settings/$section", params: { section: "profiles" } });
        setServerId(null);
      },
    },
    {
      label: "Leave Server",
      action: () => {
        navigate({ to: "/channels/$serverId", params: { serverId: "@me" } });
        setServerId(null);
      },
      danger: true,
    },
  ];

  return (
    <div className="fixed inset-0 z-[80]" onClick={() => setServerId(null)}>
      <div
        className="absolute top-14 left-[88px] w-[220px] overflow-hidden rounded-[4px] bg-[#111214] p-1.5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="truncate px-2 py-1 text-[12px] font-bold text-dc-muted">{server.name}</p>
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className={`mb-0.5 flex w-full rounded-[2px] px-2 py-1.5 text-left text-[14px] hover:bg-dc-blurple hover:text-white ${
              item.danger ? "text-dc-red" : item.accent ? "text-dc-blurple" : "text-dc-normal"
            }`}
          >
            {item.label}
          </button>
        ))}
        <Link
          to="/channels/nitro"
          onClick={() => setServerId(null)}
          className="mt-1 flex w-full rounded-[2px] px-2 py-1.5 text-[14px] text-[#ff73fa] hover:bg-dc-blurple hover:text-white"
        >
          Premium Subscriptions
        </Link>
      </div>
    </div>
  );
}
