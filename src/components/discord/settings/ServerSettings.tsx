import { Link, useNavigate } from "@tanstack/react-router";
import { useDiscordApp } from "@/lib/discord-app-context";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const sections = [
  { id: "overview", label: "Overview" },
  { id: "roles", label: "Roles" },
  { id: "emoji", label: "Emoji" },
  { id: "stickers", label: "Stickers" },
  { id: "soundboard", label: "Soundboard" },
  { id: "widgets", label: "Widget" },
  { id: "members", label: "Members" },
  { id: "invites", label: "Invites" },
  { id: "moderation", label: "Safety Setup" },
  { id: "audit", label: "Audit Log" },
  { id: "integrations", label: "Integrations" },
  { id: "community", label: "Enable Community" },
  { id: "boost", label: "Server Boost Status" },
  { id: "delete", label: "Delete Server" },
];

export function ServerSettingsPage({ serverId, section }: { serverId: string; section: string }) {
  const { servers } = useDiscordApp();
  const server = servers.find((s) => s.id === serverId);
  const navigate = useNavigate();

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
              to="/servers/$serverId/settings/$section"
              params={{ serverId, section: item.id }}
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
          <h2 className="text-[20px] font-bold text-dc-header">
            {sections.find((s) => s.id === section)?.label ?? section}
          </h2>
          {section === "overview" ? (
            <div className="mt-6 space-y-4">
              <label className="block text-[12px] font-bold text-dc-muted uppercase">
                Server Name
              </label>
              <input
                defaultValue={server?.name}
                className="h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-dc-normal outline-none"
              />
              <label className="mt-4 block text-[12px] font-bold text-dc-muted uppercase">
                Server Description
              </label>
              <textarea
                defaultValue="A community for learning and hanging out."
                className="h-24 w-full rounded-[4px] bg-[#1e1f22] p-3 text-dc-normal outline-none"
              />
              <button
                type="button"
                className="h-9 rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white"
              >
                Save Changes
              </button>
            </div>
          ) : section === "roles" ? (
            <div className="mt-6 space-y-2">
              {["Admin", "Moderator", "Member", "@everyone"].map((r) => (
                <div
                  key={r}
                  className="flex items-center justify-between rounded-[4px] bg-[#2b2d31] px-3 py-2"
                >
                  <span className="text-dc-header">{r}</span>
                  <button type="button" className="text-[14px] text-dc-link">
                    Edit
                  </button>
                </div>
              ))}
            </div>
          ) : section === "members" ? (
            <div className="mt-6 space-y-2">
              {(server?.memberGroups.flatMap((g) => g.userIds) ?? []).map((id) => (
                <div
                  key={id}
                  className="flex items-center justify-between rounded-[4px] bg-[#2b2d31] px-3 py-2"
                >
                  <span className="text-dc-header">{id}</span>
                  <button type="button" className="text-[14px] text-dc-muted">
                    Roles
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-dc-muted">
              Mock server settings panel. Changes are not persisted to a backend.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() =>
            navigate({
              to: "/channels/$serverId/$channelId",
              params: {
                serverId,
                channelId:
                  server?.groups.flatMap((g) => g.channels).find((c) => c.kind !== "voice")?.id ??
                  "general",
              },
            })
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
