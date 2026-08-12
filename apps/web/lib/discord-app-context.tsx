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
import { resolveAvatarUrl } from "@/features/uploads/avatar";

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

export type VoiceLinkStatus = "idle" | "connecting" | "connected" | "error";

type DiscordAppState = {
  servers: Server[];
  serversLoading: boolean;
  muted: boolean;
  deafened: boolean;
  cameraEnabled: boolean;
  screenSharing: boolean;
  speakingIds: string[];
  membersOpen: boolean;
  voiceChannel: { serverId: string; channelId: string } | null;
  voiceLinkStatus: VoiceLinkStatus;
  voiceError: string | null;
  voiceRemoteIds: string[];
  profileUserId: string | null;
  profilePopout: { userId: string; x: number; y: number } | null;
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
  setCameraEnabled: (v: boolean) => void;
  setScreenSharing: (v: boolean) => void;
  setSpeakingIds: (ids: string[] | ((prev: string[]) => string[])) => void;
  setMembersOpen: (v: boolean) => void;
  toggleMembers: () => void;
  joinVoice: (serverId: string, channelId: string) => void;
  leaveVoice: () => void;
  setVoiceLinkStatus: (s: VoiceLinkStatus) => void;
  setVoiceError: (e: string | null) => void;
  setVoiceRemoteIds: (ids: string[] | ((prev: string[]) => string[])) => void;
  openProfile: (userId: string | null) => void;
  openProfilePopout: (userId: string, anchor: { x: number; y: number }) => void;
  closeProfilePopout: () => void;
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
  updateMe: (patch: Partial<User>) => void;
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
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [speakingIds, setSpeakingIds] = useState<string[]>([]);
  const [membersOpen, setMembersOpen] = useState(true);
  const [voiceChannel, setVoiceChannel] = useState<DiscordAppState["voiceChannel"]>(null);
  const [voiceLinkStatus, setVoiceLinkStatus] = useState<VoiceLinkStatus>("idle");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceRemoteIds, setVoiceRemoteIds] = useState<string[]>([]);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [profilePopout, setProfilePopout] = useState<{
    userId: string;
    x: number;
    y: number;
  } | null>(null);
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
      setServers((prev) => {
        const prevById = new Map(prev.map((s) => [s.id, s]));
        return list.map((dto) => {
          const existing = prevById.get(dto.id);
          const next = toUiServer(dto, []);
          if (!existing) return next;
          return {
            ...next,
            groups: existing.groups.length ? existing.groups : next.groups,
            memberGroups: existing.memberGroups.length
              ? existing.memberGroups
              : next.memberGroups,
            messages: existing.messages,
          };
        });
      });
    } finally {
      setServersLoading(false);
    }
  }, []);

  const loadServerChannels = useCallback(async (serverId: string) => {
    const res = await fetch(`/api/v1/servers/${serverId}/channels`);
    if (!res.ok) return;
    const json = await res.json();
    const channels = (json.data as ChannelDto[]) ?? [];
    const groups = channelsToGroups(channels);
    setServers((prev) => {
      const exists = prev.some((s) => s.id === serverId);
      if (!exists) return prev;
      return prev.map((s) => (s.id === serverId ? { ...s, groups } : s));
    });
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
        avatar: resolveAvatarUrl(m.user.avatar_url, m.user.username ?? m.user.id),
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

  const updateMe = useCallback((patch: Partial<User>) => {
    setMeState((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      setMe(next);
      return next;
    });
  }, []);

  useEffect(() => {
    void refreshServers();
  }, [refreshServers]);

  const joinVoice = useCallback((serverId: string, channelId: string) => {
    setVoiceError(null);
    setVoiceLinkStatus("connecting");
    setVoiceChannel({ serverId, channelId });
  }, []);
  const leaveVoice = useCallback(() => {
    setVoiceChannel(null);
    setVoiceLinkStatus("idle");
    setVoiceError(null);
    setVoiceRemoteIds([]);
    setCameraEnabled(false);
    setScreenSharing(false);
    setSpeakingIds([]);
  }, []);

  const openProfile = useCallback((id: string | null) => {
    setProfilePopout(null);
    setProfileUserId(id);
  }, []);

  const openProfilePopout = useCallback((id: string, anchor: { x: number; y: number }) => {
    setProfileUserId(null);
    setProfilePopout({ userId: id, ...anchor });
  }, []);

  const closeProfilePopout = useCallback(() => setProfilePopout(null), []);

  const value = useMemo<DiscordAppApi>(
    () => ({
      servers,
      serversLoading,
      muted,
      deafened,
      cameraEnabled,
      screenSharing,
      speakingIds,
      membersOpen,
      voiceChannel,
      voiceLinkStatus,
      voiceError,
      voiceRemoteIds,
      profileUserId,
      profilePopout,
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
      setCameraEnabled,
      setScreenSharing,
      setSpeakingIds,
      setMembersOpen,
      toggleMembers: () => setMembersOpen((v) => !v),
      joinVoice,
      leaveVoice,
      setVoiceLinkStatus,
      setVoiceError,
      setVoiceRemoteIds,
      openProfile,
      openProfilePopout,
      closeProfilePopout,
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
      updateMe,
    }),
    [
      servers,
      serversLoading,
      muted,
      deafened,
      cameraEnabled,
      screenSharing,
      speakingIds,
      membersOpen,
      voiceChannel,
      voiceLinkStatus,
      voiceError,
      voiceRemoteIds,
      profileUserId,
      profilePopout,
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
      openProfile,
      openProfilePopout,
      closeProfilePopout,
      updateMe,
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
