import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  servers,
  dmMessages,
  dmList,
  getUser,
  type Message,
} from "@/lib/discord-data";
import { ServerRail } from "@/components/discord/ServerRail";
import { DmSidebar, ServerSidebar } from "@/components/discord/Sidebars";
import { ChatHeader, MessageList, Composer } from "@/components/discord/ChatArea";
import { MemberList, ProfilePanel } from "@/components/discord/Panels";
import { UserPanel } from "@/components/discord/UserPanel";
import { Inbox, CircleQuestionMark } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Discord Clone — Servers, DMs & Live Chat UI" },
      {
        name: "description",
        content:
          "A pixel-faithful Discord interface clone with servers, channels, direct messages, member lists and a working message composer.",
      },
      { property: "og:title", content: "Discord Clone — Servers, DMs & Live Chat UI" },
      {
        property: "og:description",
        content:
          "Explore a pixel-faithful Discord UI clone: server rail, channel sidebar, chat, reactions and member list with mock data.",
      },
    ],
  }),
  component: DiscordClone,
});

function DiscordClone() {
  const [activeServer, setActiveServer] = useState("home");
  const [activeDm, setActiveDm] = useState(dmList[0]!.id);
  const [channelByServer, setChannelByServer] = useState<Record<string, string>>({
    dnc: "design-showcase",
    toilet: "general",
    hundredx: "doubts",
    moonlight: "chat",
    ms: "general",
  });
  const [extra, setExtra] = useState<Record<string, Message[]>>({});

  const server = servers.find((s) => s.id === activeServer);
  const channelId = server ? (channelByServer[server.id] ?? "") : "";
  const channel = useMemo(
    () => server?.groups.flatMap((g) => g.channels).find((c) => c.id === channelId),
    [server, channelId],
  );

  const key = server ? `${server.id}:${channelId}` : activeDm;
  const base = server ? (server.messages[channelId] ?? []) : (dmMessages[activeDm] ?? []);
  const messages = [...base, ...(extra[key] ?? [])];

  const dmUser = server ? null : getUser(dmList.find((d) => d.id === activeDm)!.userId);

  const send = (text: string) => {
    const now = new Date();
    const time = `${now.getMonth() + 1}/${now.getDate()}/${String(now.getFullYear()).slice(2)}, ${now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
    setExtra((e) => ({
      ...e,
      [key]: [...(e[key] ?? []), { id: `${key}-${Date.now()}`, authorId: "me", time, content: text }],
    }));
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-dc-rail text-dc-normal">
      <ServerRail
        activeId={activeServer}
        onSelect={(id) => {
          setActiveServer(id);
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-8 shrink-0 items-center justify-center bg-dc-rail px-4">
          <span className="flex items-center gap-2 text-[14px] leading-4 font-semibold text-dc-header">
            {server ? (
              <>
                <img src={server.icon || undefined} alt="" className="h-5 w-5 rounded-full" />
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
            <Inbox className="h-[18px] w-[18px]" strokeWidth={1.9} />
            <CircleQuestionMark className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </span>
        </div>

        <div className="flex min-h-0 flex-1 overflow-hidden rounded-tl-[8px] bg-dc-sidebar">
          <div className="flex w-60 shrink-0 flex-col bg-dc-sidebar">
            {server ? (
              <ServerSidebar
                server={server}
                activeChannel={channelId}
                onSelect={(id) => setChannelByServer((c) => ({ ...c, [server.id]: id }))}
              />
            ) : (
              <DmSidebar activeDm={activeDm} onSelect={setActiveDm} />
            )}
            <UserPanel />
          </div>

          <main className="flex min-w-0 flex-1 flex-col bg-dc-chat">
            <ChatHeader
              channel={channel}
              dmUserId={dmUser?.id}
              onToggleMembers={() => {}}
            />
            <MessageList
              messages={messages}
              isDm={!server}
              avatar={dmUser?.avatar}
              title={server ? `Welcome to #${channel?.name ?? ""}!` : (dmUser?.name ?? "")}
              subtitle={
                server
                  ? `This is the start of the #${channel?.name ?? ""} channel.`
                  : `This is the beginning of your direct message history with ${dmUser?.name}.`
              }
            />
            <Composer
              placeholder={
                server ? `Message #${channel?.name ?? ""}` : `Message @${dmUser?.name ?? ""}`
              }
              onSend={send}
            />
          </main>

          {server ? <MemberList server={server} /> : <ProfilePanel userId={dmUser!.id} />}
        </div>
      </div>
    </div>
  );
}
