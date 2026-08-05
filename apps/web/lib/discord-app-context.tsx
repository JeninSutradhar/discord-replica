"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Server, Status } from "@/lib/discord-data";
import { setMe, upsertUsers, type User } from "@/lib/discord-data";
import { channelsToGroups, membersToGroups, toUiServer } from "@/features/servers/mapToUi";
import type { ChannelDto, ServerDto } from "@/features/servers/serialize";
import type { MemberDto } from "@/features/servers/members";

export type ModalKind =
  | "create-server"
  | "join-server"
  | "invite"
  | "create-channel"
  | "channel-settings"
  | "browse-channels"
  | "emoji"
  | "gif"
  | "sticker"
  | "pins"
  | "inbox"
  | "threads"
  | "quick-switcher"
  | "status"
  | "search"
  | "create-group-dm"
  | null;

type DiscordAppState = {
  servers: Server[];
  serversLoading: boolean;
  muted: boolean;
  deafened: boolean;
  membersOpen: boolean;
  voiceChannel: { serverId: string; channelId: string } | null;
  profileUserId: string | null;
  modal: ModalKind;
  replyTo: { messageId: string; authorId: string; text: string } | null;
  myStatus: Status;
  customStatus: string;
  theme: "dark" | "light" | "ash" | "onyx";
  inviteServerId: string | null;
  createChannelServerId: string | null;
  createChannelParentId: string | null;
  channelSettingsId: string | null;
  me: User | null;
};

type DiscordAppApi = DiscordAppState & {
  refreshServers: () => Promise<void>;
  loadServerChannels: (serverId: string) => Promise<void>;
  loadServerMembers: (serverId: string) => Promise<void>;
  setMuted: (v: boolean) => void;
  setDeafened: (v: boolean) => void;
  setMembersOpen: (v: boolean) => void;
  toggleMembers: () => void;
  joinVoice: (serverId: string, channelId: string) => void;
  leaveVoice: () => void;
  openProfile: (userId: string | null) => void;
  openModal: (modal: ModalKind) => void;
  closeModal: () => void;
  setReplyTo: (r: DiscordAppState["replyTo"]) => void;
  setMyStatus: (s: Status) => void;
  setCustomStatus: (s: string) => void;
  setTheme: (t: DiscordAppState["theme"]) => void;
  openInvite: (serverId: string) => void;
  openCreateChannel: (serverId: string, parentId?: string | null) => void;
  openChannelSettings: (channelId: string) => void;
  addServer: (server: Server) => void;
};

const DiscordAppContext = createContext<DiscordAppApi | null>(null);

export function DiscordAppProvider({
  children,
  initialMe,
  initialStatus = "online",
  initialCustomStatus = "",
}: {
  children: ReactNode;
  initialMe?: User | null;
  initialStatus?: Status;
  initialCustomStatus?: string;
}) {
  const [servers, setServers] = useState<Server[]>([]);
  const [serversLoading, setServersLoading] = useState(true);
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [membersOpen, setMembersOpen] = useState(true);
  const [voiceChannel, setVoiceChannel] = useState<DiscordAppState["voiceChannel"]>(null);
  const [profileUserId, openProfile] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [replyTo, setReplyTo] = useState<DiscordAppState["replyTo"]>(null);
  const [myStatus, setMyStatus] = useState<Status>(initialStatus);
  const [customStatus, setCustomStatus] = useState(initialCustomStatus);
  const [theme, setTheme] = useState<DiscordAppState["theme"]>("dark");
  const [inviteServerId, setInviteServerId] = useState<string | null>(null);
  const [createChannelServerId, setCreateChannelServerId] = useState<string | null>(null);
  const [createChannelParentId, setCreateChannelParentId] = useState<string | null>(null);
  const [channelSettingsId, setChannelSettingsId] = useState<string | null>(null);
  const [me, setMeState] = useState<User | null>(initialMe ?? null);

  useEffect(() => {
    if (initialMe) {
      setMe(initialMe);
      setMeState(initialMe);
    }
  }, [initialMe]);

  useEffect(() => {
    setMyStatus(initialStatus);
    setCustomStatus(initialCustomStatus);
  }, [initialStatus, initialCustomStatus]);

  const refreshServers = useCallback(async () => {
    setServersLoading(true);
    try {
      const res = await fetch("/api/v1/servers");
      if (!res.ok) {
        setServers([]);
        return;
      }
      const json = await res.json();
      const list = (json.data as ServerDto[]) ?? [];
      const withChannels = await Promise.all(
        list.map(async (s) => {
          const chRes = await fetch(`/api/v1/servers/${s.id}/channels`);
          const chJson = chRes.ok ? await chRes.json() : { data: [] };
          return toUiServer(s, (chJson.data as ChannelDto[]) ?? []);
        }),
      );
      setServers(withChannels);
    } finally {
      setServersLoading(false);
    }
  }, []);

  const loadServerChannels = useCallback(async (serverId: string) => {
    const res = await fetch(`/api/v1/servers/${serverId}/channels`);
    if (!res.ok) return;
    const json = await res.json();
    const channels = (json.data as ChannelDto[]) ?? [];
    setServers((prev) =>
      prev.map((s) =>
        s.id === serverId ? { ...s, groups: channelsToGroups(channels) } : s,
      ),
    );
  }, []);

  const loadServerMembers = useCallback(async (serverId: string) => {
    const res = await fetch(`/api/v1/servers/${serverId}/members?limit=200`);
    if (!res.ok) return;
    const json = await res.json();
    const members = (json.data as MemberDto[]) ?? [];
    upsertUsers(
      members.map((m) => ({
        id: m.user.id,
        name: m.nickname ?? m.user.display_name,
        avatar:
          m.user.avatar_url ??
          `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(m.user.username ?? m.user.id)}&radius=50`,
        status:
          m.user.status === "invisible"
            ? "offline"
            : (m.user.status as User["status"]),
      })),
    );
    const groups = membersToGroups(members);
    setServers((prev) =>
      prev.map((s) => (s.id === serverId ? { ...s, memberGroups: groups } : s)),
    );
  }, []);

  useEffect(() => {
    void refreshServers();
  }, [refreshServers]);

  const joinVoice = useCallback((serverId: string, channelId: string) => {
    setVoiceChannel({ serverId, channelId });
  }, []);
  const leaveVoice = useCallback(() => setVoiceChannel(null), []);

  const value = useMemo<DiscordAppApi>(
    () => ({
      servers,
      serversLoading,
      muted,
      deafened,
      membersOpen,
      voiceChannel,
      profileUserId,
      modal,
      replyTo,
      myStatus,
      customStatus,
      theme,
      inviteServerId,
      createChannelServerId,
      createChannelParentId,
      channelSettingsId,
      me,
      refreshServers,
      loadServerChannels,
      loadServerMembers,
      setMuted,
      setDeafened,
      setMembersOpen,
      toggleMembers: () => setMembersOpen((v) => !v),
      joinVoice,
      leaveVoice,
      openProfile,
      openModal: (m) => setModal(m),
      closeModal: () => {
        setModal(null);
        setCreateChannelParentId(null);
        setChannelSettingsId(null);
      },
      setReplyTo,
      setMyStatus,
      setCustomStatus,
      setTheme,
      openInvite: (id) => {
        setInviteServerId(id);
        setModal("invite");
      },
      openCreateChannel: (id, parentId) => {
        setCreateChannelServerId(id);
        setCreateChannelParentId(parentId ?? null);
        setModal("create-channel");
      },
      openChannelSettings: (channelId) => {
        setChannelSettingsId(channelId);
        setModal("channel-settings");
      },
      addServer: (server) => setServers((s) => [...s, server]),
    }),
    [
      servers,
      serversLoading,
      muted,
      deafened,
      membersOpen,
      voiceChannel,
      profileUserId,
      modal,
      replyTo,
      myStatus,
      customStatus,
      theme,
      inviteServerId,
      createChannelServerId,
      createChannelParentId,
      channelSettingsId,
      me,
      refreshServers,
      loadServerChannels,
      loadServerMembers,
      joinVoice,
      leaveVoice,
    ],
  );

  return (
    <DiscordAppContext.Provider value={value}>{children}</DiscordAppContext.Provider>
  );
}

export function useDiscordApp() {
  const ctx = useContext(DiscordAppContext);
  if (!ctx) throw new Error("useDiscordApp requires DiscordAppProvider");
  return ctx;
}
