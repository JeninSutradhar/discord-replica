"use client";

import { useEffect } from "react";
import { getUser } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import { useChannelMessages } from "@/features/messages/useChannelMessages";
import { useDmMessages } from "@/features/dms/useDmMessages";
import { useDmList } from "@/features/dms/useDmList";
import { DmSidebar, ServerSidebar } from "./Sidebars";
import { UserPanel } from "./UserPanel";
import { ChatHeader, MessageList, Composer } from "./ChatArea";
import { MemberList, ProfilePanel } from "./Panels";
import { VoiceStage } from "./voice/VoiceStage";
import { FriendsPage } from "./home/FriendsPage";
import { NitroPage, ShopPage, QuestsPage } from "./home/HomePages";
import { useChannelPermissions } from "@/features/permissions/useChannelPermissions";
import { useTyping } from "@/features/typing/useTyping";
import { ChannelSkeleton, CenteredSpinner, LoadingSpinner, MessageSkeleton } from "./loading/Skeletons";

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

function GuildChat({
  serverId,
  channelId,
}: {
  serverId: string;
  channelId: string;
}) {
  const {
    servers,
    serversLoading,
    loadServerChannels,
    loadServerMembers,
    membersOpen,
    toggleMembers,
    voiceChannel,
  } = useDiscordApp();
  const {
    messages,
    sendMessage,
    toggleReaction,
    pinMessage,
    editMessage,
    deleteMessage,
    isLoading,
    hasOlder,
    loadOlder,
    isFetchingOlder,
  } =
    useChannelMessages(channelId);
  const { data: perms } = useChannelPermissions(channelId);
  const { typingLabel, notifyTyping, stopTyping } = useTyping(channelId);
  const canSend = perms?.send_messages !== false;
  const canPin = perms?.manage_messages === true;

  const handlePin = async (messageId: string, pinned: boolean) => {
    try {
      await pinMessage(messageId, pinned);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Pin failed");
    }
  };

  useEffect(() => {
    void loadServerChannels(serverId);
    void loadServerMembers(serverId);
  }, [serverId, loadServerChannels, loadServerMembers]);

  // Re-fetch channels once the server row exists (avoids race with refreshServers).
  const server = servers.find((s) => s.id === serverId);
  const channelCount = server?.groups.reduce((n, g) => n + g.channels.length, 0) ?? 0;
  useEffect(() => {
    if (!server || channelCount > 0) return;
    void loadServerChannels(serverId);
  }, [server, serverId, channelCount, loadServerChannels]);

  if (serversLoading && !server) {
    return (
      <>
        <div className="flex w-60 shrink-0 flex-col bg-dc-sidebar">
          <ChannelSkeleton />
          <UserPanel />
        </div>
        <CenteredSpinner label="Loading server…" />
      </>
    );
  }
  if (!server) {
    return (
      <div className="flex flex-1 items-center justify-center text-dc-muted">
        Server not found
      </div>
    );
  }

  const channel = server.groups.flatMap((g) => g.channels).find((c) => c.id === channelId);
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
            {hasOlder ? (
              <button
                type="button"
                onClick={loadOlder}
                className="flex items-center gap-2 px-4 py-2 text-left text-[12px] text-dc-link hover:underline"
              >
                {isFetchingOlder ? <LoadingSpinner size={14} /> : null}
                {isFetchingOlder ? "Loading…" : "Load older messages"}
              </button>
            ) : null}
            {isLoading ? (
              <MessageSkeleton />
            ) : (
              <MessageList
                messages={messages}
                title={`Welcome to #${channel?.name ?? ""}!`}
                subtitle={`This is the start of the #${channel?.name ?? ""} channel.`}
                channelId={channelId}
                onToggleReaction={toggleReaction}
                onPin={canPin ? handlePin : undefined}
                onEdit={editMessage}
                onDelete={deleteMessage}
              />
            )}
            <Composer
              placeholder={`Message #${channel?.name ?? ""}`}
              channelId={channelId}
              onSend={sendMessage}
              canSend={canSend}
              denyReason={
                canSend
                  ? null
                  : "You do not have permission to send messages in this channel."
              }
              typingLabel={typingLabel}
              onTyping={notifyTyping}
              onStopTyping={stopTyping}
            />
          </>
        )}
      </main>
      {membersOpen && !isVoiceOnly && <MemberList server={server} />}
    </>
  );
}

export function ChannelView({ serverId, channelId }: { serverId: string; channelId: string }) {
  const { membersOpen, toggleMembers, openProfile } = useDiscordApp();
  const { data: dmList = [], isLoading: dmsLoading } = useDmList();
  const {
    messages,
    sendMessage,
    editMessage,
    deleteMessage,
    isLoading,
    hasOlder,
    loadOlder,
    isFetchingOlder,
  } = useDmMessages(serverId === "@me" || serverId === "me" ? channelId : undefined);
  const isDm = serverId === "@me" || serverId === "me";
  const { typingLabel, notifyTyping, stopTyping } = useTyping(isDm ? channelId : undefined);

  if (serverId === "@me" || serverId === "me") {
    if (dmsLoading) {
      return (
        <HomeSidebarLayout activeNav="friends">
          <div className="flex flex-1 items-center justify-center text-dc-muted">
            Loading DMs…
          </div>
        </HomeSidebarLayout>
      );
    }

    const dm = dmList.find((d) => d.id === channelId);
    if (!dm) {
      return (
        <HomeSidebarLayout activeNav="friends">
          <FriendsPage />
        </HomeSidebarLayout>
      );
    }

    const dmUser = getUser(dm.userId);

    return (
      <HomeSidebarLayout activeDm={dm.id}>
        <main className="flex min-w-0 flex-1 flex-col bg-dc-chat">
          <ChatHeader dmUserId={dmUser.id} onToggleMembers={toggleMembers} />
          {hasOlder ? (
            <button
              type="button"
              onClick={loadOlder}
              className="px-4 py-2 text-left text-[12px] text-dc-link hover:underline"
            >
              {isFetchingOlder ? "Loading…" : "Load older messages"}
            </button>
          ) : null}
          {isLoading ? (
            <div className="flex flex-1 items-center justify-center text-dc-muted">
              Loading messages…
            </div>
          ) : (
            <MessageList
              messages={messages}
              isDm
              avatar={dm.avatar || dmUser.avatar}
              title={dm.name}
              subtitle={`This is the beginning of your direct message history with ${dm.name}.`}
              channelId={dm.id}
              onEdit={editMessage}
              onDelete={deleteMessage}
            />
          )}
          <Composer
            placeholder={`Message @${dm.name}`}
            channelId={dm.id}
            onSend={(payload) => {
              const text = typeof payload === "string" ? payload : payload.content;
              sendMessage(text);
              stopTyping();
            }}
            typingLabel={typingLabel}
            onTyping={notifyTyping}
            onStopTyping={stopTyping}
          />
        </main>
        {membersOpen && (
          <ProfilePanel userId={dm.userId} onViewFull={() => openProfile(dm.userId)} />
        )}
      </HomeSidebarLayout>
    );
  }

  return <GuildChat serverId={serverId} channelId={channelId} />;
}
