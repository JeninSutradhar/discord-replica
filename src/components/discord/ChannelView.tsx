import { dmList, dmMessages, getUser } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import { DmSidebar, ServerSidebar } from "./Sidebars";
import { UserPanel } from "./UserPanel";
import { ChatHeader, MessageList, Composer } from "./ChatArea";
import { MemberList, ProfilePanel } from "./Panels";
import { VoiceStage } from "./voice/VoiceStage";
import { FriendsPage } from "./home/FriendsPage";
import { NitroPage, ShopPage, QuestsPage } from "./home/HomePages";

export function HomeSidebarLayout({
  children,
  activeDm,
  activeNav,
}: {
  children: React.ReactNode;
  activeDm?: string;
  activeNav?: string;
}) {
  return (
    <>
      <div className="flex w-60 shrink-0 flex-col bg-dc-sidebar">
        <DmSidebar activeDm={activeDm} activeNav={activeNav} />
        <UserPanel />
      </div>
      {children}
    </>
  );
}

export function FriendsView() {
  return (
    <HomeSidebarLayout activeNav="friends">
      <FriendsPage />
    </HomeSidebarLayout>
  );
}

export function NitroView() {
  return (
    <HomeSidebarLayout activeNav="nitro">
      <NitroPage />
    </HomeSidebarLayout>
  );
}

export function ShopView() {
  return (
    <HomeSidebarLayout activeNav="shop">
      <ShopPage />
    </HomeSidebarLayout>
  );
}

export function QuestsView() {
  return (
    <HomeSidebarLayout activeNav="quests">
      <QuestsPage />
    </HomeSidebarLayout>
  );
}

export function ChannelView({ serverId, channelId }: { serverId: string; channelId: string }) {
  const {
    servers,
    extraMessages,
    sendMessage,
    membersOpen,
    toggleMembers,
    voiceChannel,
    openProfile,
  } = useDiscordApp();

  if (serverId === "@me") {
    const dm = dmList.find((d) => d.id === channelId) ?? dmList[0]!;
    const dmUser = getUser(dm.userId);
    const key = dm.id;
    const messages = [...(dmMessages[dm.id] ?? []), ...(extraMessages[key] ?? [])];

    return (
      <HomeSidebarLayout activeDm={dm.id}>
        <main className="flex min-w-0 flex-1 flex-col bg-dc-chat">
          <ChatHeader dmUserId={dmUser.id} onToggleMembers={toggleMembers} />
          <MessageList
            messages={messages}
            isDm
            avatar={dmUser.avatar}
            title={dmUser.name}
            subtitle={`This is the beginning of your direct message history with ${dmUser.name}.`}
          />
          <Composer placeholder={`Message @${dmUser.name}`} onSend={(t) => sendMessage(key, t)} />
        </main>
        {membersOpen && (
          <ProfilePanel userId={dmUser.id} onViewFull={() => openProfile(dmUser.id)} />
        )}
      </HomeSidebarLayout>
    );
  }

  const server = servers.find((s) => s.id === serverId);
  if (!server) {
    return (
      <div className="flex flex-1 items-center justify-center text-dc-muted">Server not found</div>
    );
  }

  const channel = server.groups.flatMap((g) => g.channels).find((c) => c.id === channelId);
  const key = `${server.id}:${channelId}`;
  const messages = [...(server.messages[channelId] ?? []), ...(extraMessages[key] ?? [])];
  const isVoiceOnly = channel?.kind === "voice";
  const showVoiceStage =
    isVoiceOnly ||
    (voiceChannel?.serverId === server.id && voiceChannel.channelId === channelId);

  return (
    <>
      <div className="flex w-60 shrink-0 flex-col bg-dc-sidebar">
        <ServerSidebar server={server} activeChannel={channelId} />
        <UserPanel />
      </div>
      <main className="flex min-w-0 flex-1 flex-col bg-dc-chat">
        {showVoiceStage && isVoiceOnly ? (
          <VoiceStage server={server} channelId={voiceChannel?.channelId ?? channelId} />
        ) : (
          <>
            <ChatHeader channel={channel} onToggleMembers={toggleMembers} />
            <MessageList
              messages={messages}
              title={`Welcome to #${channel?.name ?? ""}!`}
              subtitle={`This is the start of the #${channel?.name ?? ""} channel.`}
            />
            <Composer
              placeholder={`Message #${channel?.name ?? ""}`}
              onSend={(t) => sendMessage(key, t)}
            />
          </>
        )}
      </main>
      {membersOpen && !isVoiceOnly && <MemberList server={server} />}
    </>
  );
}
