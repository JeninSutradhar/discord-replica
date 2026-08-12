import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useDiscordApp } from "@/lib/discord-app-context";
import { useServerPermissions } from "@/features/permissions/useServerPermissions";

export function ServerMenu() {
  const [serverId, setServerId] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const { openInvite, openCreateChannel, servers, refreshServers } = useDiscordApp();
  const router = useRouter();
  const server = servers.find((s) => s.id === serverId);
  const { data: perms } = useServerPermissions(serverId);

  useEffect(() => {
    const handler = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      setServerId(id);
    };
    document.addEventListener("dc-server-menu", handler);
    return () => document.removeEventListener("dc-server-menu", handler);
  }, []);

  if (!serverId || !server) return null;

  const leave = async () => {
    setLeaving(true);
    try {
      const res = await fetch(`/api/v1/servers/${serverId}/leave`, { method: "POST" });
      if (res.ok || res.status === 204) {
        await refreshServers();
        router.push("/channels/@me");
        setServerId(null);
      }
    } finally {
      setLeaving(false);
    }
  };

  const canManageServer = perms?.manage_server || perms?.is_owner;
  const canManageChannels = perms?.manage_channels || perms?.is_owner;
  const canInvite = perms?.create_instant_invite !== false;

  const items = [
    ...(canInvite
      ? [
          {
            label: "Invite People",
            action: () => {
              openInvite(serverId);
              setServerId(null);
            },
            accent: true,
            danger: false,
          },
        ]
      : []),
    ...(canManageServer
      ? [
          {
            label: "Server Settings",
            action: () => {
              router.push(`/servers/${serverId}/settings/overview`);
              setServerId(null);
            },
            accent: false,
            danger: false,
          },
        ]
      : []),
    ...(canManageChannels
      ? [
          {
            label: "Create Channel",
            action: () => {
              openCreateChannel(serverId);
              setServerId(null);
            },
            accent: false,
            danger: false,
          },
        ]
      : []),
    ...(canManageServer
      ? [
          {
            label: "Edit Server Profile",
            action: () => {
              router.push(`/servers/${serverId}/settings/overview`);
              setServerId(null);
            },
            accent: false,
            danger: false,
          },
        ]
      : []),
    {
      label: leaving ? "Leaving…" : "Leave Server",
      action: () => {
        void leave();
      },
      accent: false,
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
            disabled={leaving && item.danger}
            className={`mb-0.5 flex w-full rounded-[2px] px-2 py-1.5 text-left text-[14px] hover:bg-dc-blurple hover:text-white disabled:opacity-50 ${
              item.danger ? "text-dc-red" : item.accent ? "text-dc-blurple" : "text-dc-normal"
            }`}
          >
            {item.label}
          </button>
        ))}
        <Link
          href="/channels/nitro"
          onClick={() => setServerId(null)}
          className="mt-1 flex w-full rounded-[2px] px-2 py-1.5 text-[14px] text-[#ff73fa] hover:bg-dc-blurple hover:text-white"
        >
          Premium Subscriptions
        </Link>
      </div>
    </div>
  );
}
