"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDiscordApp } from "@/lib/discord-app-context";
import { ServerSettingsOverview } from "./ServerSettingsOverview";
import { ServerRolesPanel } from "./ServerRolesPanel";
import { ServerModerationPanel, ServerAuditPanel } from "./ServerModerationPanel";
import { ChannelOverwritesPanel } from "./ChannelOverwritesPanel";
import { ServerEmojiPanel, ServerAutomodPanel } from "./ServerEmojiAutomodPanels";
import { ServerMembersPanel } from "./ServerMembersPanel";
import { ServerInvitesPanel } from "./ServerInvitesPanel";
import { ServerDeletePanel } from "./ServerDeletePanel";
import { ServerIntegrationsPanel } from "./ServerIntegrationsPanel";

const sections = [
  { id: "overview", label: "Overview" },
  { id: "roles", label: "Roles" },
  { id: "permissions", label: "Channel Permissions" },
  { id: "emoji", label: "Emoji" },
  { id: "automod", label: "AutoMod" },
  { id: "members", label: "Members" },
  { id: "invites", label: "Invites" },
  { id: "moderation", label: "Safety Setup" },
  { id: "integrations", label: "Integrations" },
  { id: "audit", label: "Audit Log" },
  { id: "delete", label: "Delete Server" },
];

export function ServerSettingsLayout({
  serverId,
  section,
}: {
  serverId: string;
  section: string;
}) {
  const { servers } = useDiscordApp();
  const server = servers.find((s) => s.id === serverId);
  const router = useRouter();
  const firstChannel =
    server?.groups.flatMap((g) => g.channels).find((c) => c.kind !== "voice")?.id ??
    server?.groups[0]?.channels[0]?.id;

  return (
    <div className="fixed inset-0 z-[90] flex bg-[#313338] text-dc-normal">
      <aside className="dc-scroll flex w-[218px] shrink-0 flex-col items-end overflow-y-auto bg-[#2b2d31] py-15 pr-1.5 pl-5">
        <div className="w-[192px]">
          <p className="mb-1 truncate px-2.5 text-[12px] font-bold text-dc-muted uppercase">
            {server?.name ?? "Server"}
          </p>
          {sections.map((item) => (
            <Link
              key={item.id}
              href={`/servers/${serverId}/settings/${item.id}`}
              className={cn(
                "mb-0.5 block rounded-[4px] px-2.5 py-1.5 text-[16px]",
                item.id === "delete" && "text-dc-red",
                section === item.id
                  ? "bg-dc-modifier-selected text-dc-header"
                  : "text-dc-muted hover:bg-dc-modifier-hover hover:text-dc-header",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </aside>
      <main className="dc-scroll relative flex-1 overflow-y-auto px-10 py-15">
        <div className="mx-auto max-w-[740px]">
          {section === "overview" || section === "general" ? (
            <ServerSettingsOverview serverId={serverId} />
          ) : section === "roles" ? (
            <ServerRolesPanel serverId={serverId} />
          ) : section === "permissions" ? (
            <ChannelOverwritesPanel serverId={serverId} />
          ) : section === "moderation" ? (
            <ServerModerationPanel serverId={serverId} />
          ) : section === "audit" ? (
            <ServerAuditPanel serverId={serverId} />
          ) : section === "emoji" ? (
            <ServerEmojiPanel serverId={serverId} />
          ) : section === "automod" ? (
            <ServerAutomodPanel serverId={serverId} />
          ) : section === "members" ? (
            <ServerMembersPanel serverId={serverId} />
          ) : section === "invites" ? (
            <ServerInvitesPanel serverId={serverId} />
          ) : section === "delete" ? (
            <ServerDeletePanel serverId={serverId} />
          ) : section === "integrations" ? (
            <ServerIntegrationsPanel serverId={serverId} />
          ) : (
            <>
              <h2 className="text-[20px] font-bold text-dc-header">
                {sections.find((s) => s.id === section)?.label ?? section}
              </h2>
              <p className="mt-4 text-dc-muted">This settings section is coming soon.</p>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() =>
            router.push(
              firstChannel
                ? `/channels/${serverId}/${firstChannel}`
                : `/channels/${serverId}`,
            )
          }
          className="absolute top-15 right-10 flex flex-col items-center gap-1 text-dc-muted hover:text-dc-header"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-dc-muted">
            <X className="h-5 w-5" />
          </span>
          <span className="text-[13px] font-semibold">ESC</span>
        </button>
      </main>
    </div>
  );
}
