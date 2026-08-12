import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  servers as seedServers,
  type Message,
  type Server,
  type Status,
} from "@/lib/discord-data";

export type ModalKind =
  | "create-server"
  | "join-server"
  | "invite"
  | "create-channel"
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
  | null;

type DiscordAppState = {
  servers: Server[];
  extraMessages: Record<string, Message[]>;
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
};

type DiscordAppApi = DiscordAppState & {
  sendMessage: (key: string, content: string) => void;
  addServer: (server: Server) => void;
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
  openCreateChannel: (serverId: string) => void;
  addChannel: (serverId: string, channel: Server["groups"][0]["channels"][0], groupId?: string) => void;
  toggleReaction: (key: string, messageId: string, emoji: string) => void;
};

const DiscordAppContext = createContext<DiscordAppApi | null>(null);

export function DiscordAppProvider({ children }: { children: ReactNode }) {
  const [servers, setServers] = useState<Server[]>(() => structuredClone(seedServers));
  const [extraMessages, setExtraMessages] = useState<Record<string, Message[]>>({});
  const [muted, setMuted] = useState(true);
  const [deafened, setDeafened] = useState(false);
  const [membersOpen, setMembersOpen] = useState(true);
  const [voiceChannel, setVoiceChannel] = useState<DiscordAppState["voiceChannel"]>(null);
  const [profileUserId, openProfile] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [replyTo, setReplyTo] = useState<DiscordAppState["replyTo"]>(null);
  const [myStatus, setMyStatus] = useState<Status>("online");
  const [customStatus, setCustomStatus] = useState("have a plan to kill everyo...");
  const [theme, setTheme] = useState<DiscordAppState["theme"]>("dark");
  const [inviteServerId, setInviteServerId] = useState<string | null>(null);
  const [createChannelServerId, setCreateChannelServerId] = useState<string | null>(null);

  const sendMessage = useCallback((key: string, content: string) => {
    const now = new Date();
    const time = `${now.getMonth() + 1}/${now.getDate()}/${String(now.getFullYear()).slice(2)}, ${now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
    setExtraMessages((e) => ({
      ...e,
      [key]: [
        ...(e[key] ?? []),
        {
          id: `${key}-${Date.now()}`,
          authorId: "me",
          time,
          content,
          ...(replyTo
            ? { reply: { authorId: replyTo.authorId, text: replyTo.text } }
            : {}),
        },
      ],
    }));
    setReplyTo(null);
  }, [replyTo]);

  const addServer = useCallback((server: Server) => {
    setServers((s) => [...s, server]);
  }, []);

  const joinVoice = useCallback((serverId: string, channelId: string) => {
    setVoiceChannel({ serverId, channelId });
  }, []);

  const leaveVoice = useCallback(() => setVoiceChannel(null), []);

  const openModal = useCallback((m: ModalKind) => setModal(m), []);
  const closeModal = useCallback(() => {
    setModal(null);
    setInviteServerId(null);
    setCreateChannelServerId(null);
  }, []);

  const openInvite = useCallback((serverId: string) => {
    setInviteServerId(serverId);
    setModal("invite");
  }, []);

  const openCreateChannel = useCallback((serverId: string) => {
    setCreateChannelServerId(serverId);
    setModal("create-channel");
  }, []);

  const addChannel = useCallback(
    (serverId: string, channel: Server["groups"][0]["channels"][0], groupId?: string) => {
      setServers((list) =>
        list.map((s) => {
          if (s.id !== serverId) return s;
          const groups = [...s.groups];
          const gi = groupId ? groups.findIndex((g) => g.id === groupId) : 0;
          const idx = gi >= 0 ? gi : 0;
          const g = groups[idx]!;
          groups[idx] = { ...g, channels: [...g.channels, channel] };
          return { ...s, groups, messages: { ...s.messages, [channel.id]: [] } };
        }),
      );
    },
    [],
  );

  const toggleReaction = useCallback((key: string, messageId: string, emoji: string) => {
    setExtraMessages((prev) => {
      const list = [...(prev[key] ?? [])];
      // Only mutate extras; for seed messages store overlay reactions in extras as no-ops for now
      void messageId;
      void emoji;
      return { ...prev, [key]: list };
    });
  }, []);

  const value = useMemo<DiscordAppApi>(
    () => ({
      servers,
      extraMessages,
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
      sendMessage,
      addServer,
      setMuted,
      setDeafened,
      setMembersOpen,
      toggleMembers: () => setMembersOpen((v) => !v),
      joinVoice,
      leaveVoice,
      openProfile,
      openModal,
      closeModal,
      setReplyTo,
      setMyStatus,
      setCustomStatus,
      setTheme,
      openInvite,
      openCreateChannel,
      addChannel,
      toggleReaction,
    }),
    [
      servers,
      extraMessages,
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
      sendMessage,
      addServer,
      joinVoice,
      leaveVoice,
      closeModal,
      openModal,
      openInvite,
      openCreateChannel,
      addChannel,
      toggleReaction,
    ],
  );

  return <DiscordAppContext.Provider value={value}>{children}</DiscordAppContext.Provider>;
}

export function useDiscordApp() {
  const ctx = useContext(DiscordAppContext);
  if (!ctx) throw new Error("useDiscordApp must be used within DiscordAppProvider");
  return ctx;
}
