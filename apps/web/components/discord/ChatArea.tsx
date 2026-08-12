import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { getUser, type Message, type Channel } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import { setReactTarget } from "@/features/messages/reactTarget";
import { uploadFile } from "@/features/uploads/clientUpload";
import type { SendPayload } from "@/features/messages/useChannelMessages";
import { renderMessageContent } from "@/features/messages/renderContent";
import { Avatar, ChannelIcon } from "./primitives";
import {
  Hash,
  Bell,
  Pin,
  Users,
  Inbox,
  CircleQuestionMark,
  Search,
  PlusCircle,
  Gift,
  Smile,
  Sticker,
  AtSign,
  Reply,
  MoreHorizontal,
  MessageSquarePlus,
  Pencil,
  Trash2,
  Phone,
  Video,
  UserPlus,
  CircleUser,
  MessagesSquare,
} from "lucide-react";

function Toolbar({ dm, onToggleMembers }: { dm?: boolean; onToggleMembers: () => void }) {
  const { openModal } = useDiscordApp();
  const icons = dm
    ? [
        { Icon: Phone, action: () => undefined },
        { Icon: Video, action: () => undefined },
        { Icon: Pin, action: () => openModal("pins") },
        { Icon: UserPlus, action: () => undefined },
        { Icon: CircleUser, action: onToggleMembers },
      ]
    : [
        { Icon: MessagesSquare, action: () => openModal("threads") },
        { Icon: Bell, action: () => undefined },
        { Icon: Pin, action: () => openModal("pins") },
        { Icon: Users, action: onToggleMembers },
      ];
  return (
    <div className="flex items-center gap-4">
      {icons.map(({ Icon, action }, i) => (
        <button
          key={i}
          type="button"
          onClick={action}
          className="text-dc-muted transition-colors hover:text-dc-normal"
        >
          <Icon className="h-6 w-6" strokeWidth={1.8} />
        </button>
      ))}
      <button
        type="button"
        onClick={() => openModal("search")}
        className="relative flex h-6 w-[144px] items-center rounded-[4px] bg-dc-rail px-1.5 text-[14px] font-medium text-dc-muted hover:text-dc-normal"
      >
        Search
        <Search className="absolute top-1 right-1 h-4 w-4" strokeWidth={2.4} />
      </button>
      <button
        type="button"
        onClick={() => openModal("inbox")}
        className="text-dc-muted transition-colors hover:text-dc-normal"
      >
        <Inbox className="h-6 w-6" strokeWidth={1.8} />
      </button>
      <a
        href="https://support.discord.com"
        target="_blank"
        rel="noreferrer"
        className="text-dc-muted transition-colors hover:text-dc-normal"
      >
        <CircleQuestionMark className="h-6 w-6" strokeWidth={1.8} />
      </a>
    </div>
  );
}

export function ChatHeader({
  channel,
  dmUserId,
  onToggleMembers,
}: {
  channel?: Channel | undefined;
  dmUserId?: string | undefined;
  onToggleMembers: () => void;
}) {
  const u = dmUserId ? getUser(dmUserId) : null;
  return (
    <header className="flex h-12 shrink-0 items-center justify-between px-4 shadow-[0_1px_0_rgba(0,0,0,0.2),0_1.5px_0_rgba(0,0,0,0.05)]">
      <div className="flex min-w-0 items-center gap-2">
        {u ? (
          <>
            <Avatar src={u.avatar} alt={u.name} size={24} status={u.status} ring="var(--dc-chat)" />
            <span className="truncate text-[16px] leading-5 font-semibold text-dc-header">
              {u.name}
            </span>
            {u.tag && (
              <span className="rounded-[3px] bg-dc-divider px-1 text-[10px] leading-[14px] font-bold text-dc-header uppercase">
                {u.tag.label}
              </span>
            )}
          </>
        ) : (
          <>
            <ChannelIcon kind={channel?.kind ?? "text"} className="h-6 w-6 text-dc-muted" />
            {channel?.emoji && <span className="text-[15px]">{channel.emoji}</span>}
            <span className="truncate text-[16px] leading-5 font-semibold text-dc-header">
              {channel?.name}
            </span>
            {channel?.topic && (
              <>
                <span className="mx-2 h-6 w-px bg-dc-divider" />
                <span className="truncate text-[14px] leading-4 font-medium text-dc-muted">
                  {channel.topic}
                </span>
              </>
            )}
          </>
        )}
      </div>
      <div onClick={(e) => e.stopPropagation()}>
        <Toolbar dm={!!u} onToggleMembers={onToggleMembers} />
      </div>
    </header>
  );
}

function MessageActions({
  onReply,
  onReact,
  onPin,
  pinTitle,
  onEdit,
  onDelete,
  onReport,
}: {
  onReply: () => void;
  onReact: () => void;
  onPin?: (() => void) | undefined;
  pinTitle?: string;
  onEdit?: (() => void) | undefined;
  onDelete?: (() => void) | undefined;
  onReport?: (() => void) | undefined;
}) {
  const { openModal } = useDiscordApp();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="absolute -top-4 right-4 hidden items-center rounded-[4px] border border-black/10 bg-[#313338] shadow-[0_0_0_1px_rgba(30,31,34,0.6)] group-hover:flex">
      {[
        { Icon: Smile, action: onReact, title: "Add Reaction" },
        ...(onPin ? [{ Icon: Pin, action: onPin, title: pinTitle ?? "Pin" }] : []),
        { Icon: Reply, action: onReply, title: "Reply" },
        ...(onEdit ? [{ Icon: Pencil, action: onEdit, title: "Edit" }] : []),
        { Icon: MessageSquarePlus, action: () => openModal("threads"), title: "Threads" },
      ].map(({ Icon, action, title }, i) => (
        <button
          key={i}
          type="button"
          title={title}
          onClick={action}
          className="flex h-8 w-8 items-center justify-center text-dc-muted transition-colors hover:bg-dc-modifier-hover hover:text-dc-header"
        >
          <Icon className="h-5 w-5" strokeWidth={1.8} />
        </button>
      ))}
      <div className="relative">
        <button
          type="button"
          title="More"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex h-8 w-8 items-center justify-center text-dc-muted transition-colors hover:bg-dc-modifier-hover hover:text-dc-header"
        >
          <MoreHorizontal className="h-5 w-5" strokeWidth={1.8} />
        </button>
        {menuOpen && (onDelete || onEdit || onReport) ? (
          <div className="absolute top-9 right-0 z-20 min-w-[140px] overflow-hidden rounded-[4px] bg-[#111214] py-1 shadow-xl">
            {onEdit ? (
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[14px] text-dc-normal hover:bg-dc-blurple hover:text-white"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit();
                }}
              >
                <Pencil className="h-4 w-4" /> Edit Message
              </button>
            ) : null}
            {onReport ? (
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[14px] text-dc-normal hover:bg-dc-blurple hover:text-white"
                onClick={() => {
                  setMenuOpen(false);
                  onReport();
                }}
              >
                Report Message
              </button>
            ) : null}
            {onDelete ? (
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[14px] text-dc-red hover:bg-dc-red hover:text-white"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete();
                }}
              >
                <Trash2 className="h-4 w-4" /> Delete Message
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Embed({ embed }: { embed: NonNullable<Message["embed"]> }) {
  return (
    <div className="mt-1 max-w-[520px] rounded-[4px] border-l-4 border-dc-blurple bg-[#2b2d31] px-4 py-3">
      <a
        className="text-[16px] leading-5 font-semibold text-dc-link hover:underline"
        href={embed.url}
      >
        {embed.title}
      </a>
      <p className="mt-2 text-[14px] leading-[18px] text-dc-normal">{embed.description}</p>
    </div>
  );
}

const MEDIA_URL_RE =
  /https?:\/\/\S+\.(?:gif|png|jpe?g|webp|mp4)(?:\?\S*)?|https?:\/\/(?:media\d*\.)?(?:giphy\.com|tenor\.com)\/\S+/gi;

function isMediaUrl(url: string) {
  return /(?:\.gif|\.png|\.jpe?g|\.webp|\.mp4)(?:\?|$)/i.test(url) ||
    /(?:giphy\.com|tenor\.com)\//i.test(url);
}

function extractMediaUrls(text: string): string[] {
  const matches = text.match(MEDIA_URL_RE) ?? [];
  return [...new Set(matches.map((u) => u.replace(/[),.;!?]+$/, "")))];
}

function renderContent(text: string, hideUrls?: Set<string>) {
  return renderMessageContent(text, hideUrls);
}

function MessageRow({
  m,
  grouped,
  channelId,
  onToggleReaction,
  onPin,
  onEdit,
  onDelete,
}: {
  m: Message;
  grouped: boolean;
  channelId?: string | undefined;
  onToggleReaction?: ((messageId: string, emoji: string, me: boolean) => void) | undefined;
  onPin?: ((messageId: string, pinned: boolean) => void) | undefined;
  onEdit?: ((messageId: string, content: string) => Promise<void>) | undefined;
  onDelete?: ((messageId: string) => Promise<void>) | undefined;
}) {
  const author = getUser(m.authorId);
  const { setReplyTo, openProfilePopout, openModal, me } = useDiscordApp();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(m.content ?? "");
  const isOwn = !!me && (m.authorId === me.id || m.authorId === "me");
  const mediaFromContent = m.content ? extractMediaUrls(m.content).filter(isMediaUrl) : [];
  const images = [
    ...(m.image ? [m.image] : []),
    ...mediaFromContent.filter((u) => u !== m.image),
  ];
  const hideUrls = new Set(mediaFromContent);
  const textWithoutOnlyMedia =
    m.content &&
    m.content
      .split(/\s+/)
      .filter((t) => t && !isMediaUrl(t.replace(/[),.;!?]+$/, "")))
      .join(" ")
      .trim();
  const showText = Boolean(textWithoutOnlyMedia || (m.content && !mediaFromContent.length));


  return (
    <div id={`msg-${m.id}`} className="group relative px-4 py-0.5 hover:bg-[rgba(2,2,2,0.06)]">
      <MessageActions
        onReply={() =>
          setReplyTo({ messageId: m.id, authorId: m.authorId, text: m.content ?? "" })
        }
        onReact={() => {
          if (channelId) {
            setReactTarget({ channelId, messageId: m.id });
          }
          openModal("emoji");
        }}
        onPin={onPin ? () => void onPin(m.id, m.pinned ?? false) : undefined}
        pinTitle={m.pinned ? "Unpin" : "Pin"}
        onEdit={
          isOwn && onEdit
            ? () => {
                setDraft(m.content ?? "");
                setEditing(true);
              }
            : undefined
        }
        onDelete={
          isOwn && onDelete
            ? () => {
                if (window.confirm("Delete this message?")) void onDelete(m.id);
              }
            : undefined
        }
        onReport={
          !isOwn
            ? () => {
                const reason = window.prompt("Why are you reporting this message?");
                if (!reason?.trim() || !channelId) return;
                void fetch("/api/v1/reports", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    reason: reason.trim(),
                    channel_id: channelId,
                    message_id: m.id,
                    reported_user_id: m.authorId,
                  }),
                }).then((res) => {
                  if (res.ok) window.alert("Report submitted. Thanks for helping keep the community safe.");
                  else window.alert("Could not submit report.");
                });
              }
            : undefined
        }
      />
      {m.reply && (
        <div className="mb-0.5 flex items-center gap-1 pl-[56px] text-[14px] leading-[1.125rem] text-dc-muted">
          <span className="absolute left-[38px] mt-2 h-2 w-[34px] rounded-tl-[6px] border-t-2 border-l-2 border-[#4e5058]" />
          <Avatar src={getUser(m.reply.authorId).avatar} alt="" size={16} />
          <span
            className="font-medium"
            style={{ color: getUser(m.reply.authorId).color ?? "#f2f3f5" }}
          >
            {getUser(m.reply.authorId).name}
          </span>
          <span className="truncate opacity-90">{m.reply.text}</span>
        </div>
      )}
      <div className="flex gap-4">
        {grouped && !m.reply ? (
          <span className="w-10 shrink-0 pt-[3px] text-right text-[11px] leading-[1.375rem] text-dc-faint opacity-0 group-hover:opacity-100">
            {m.time.split(", ")[1]?.replace(/:\d\d /, " ")}
          </span>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              openProfilePopout(author.id, { x: r.right + 8, y: r.top });
            }}
          >
            <Avatar src={author.avatar} alt={author.name} size={40} className="mt-0.5" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          {(!grouped || m.reply) && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  openProfilePopout(author.id, { x: r.right + 8, y: r.top });
                }}
                className="text-[16px] leading-[1.375rem] font-medium hover:underline"
                style={{ color: author.color ?? "#f2f3f5" }}
              >
                {author.name}
              </button>
              {author.tag && (
                <span
                  className="flex h-[15px] items-center rounded-[3px] px-1 text-[10px] leading-none font-bold text-white uppercase"
                  style={{ backgroundColor: author.tag.kind === "bot" ? "#5865f2" : "#3f4147" }}
                >
                  {author.tag.label}
                </span>
              )}
              <span className="text-[12px] leading-[1.375rem] font-medium text-dc-faint">
                {m.time}
              </span>
              {m.pinned ? (
                <span className="flex items-center gap-0.5 text-[12px] text-dc-muted">
                  <Pin className="h-3 w-3" />
                  Pinned
                </span>
              ) : null}
            </div>
          )}
          {editing ? (
            <div className="mt-1">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={2}
                className="w-full resize-none rounded-[8px] bg-dc-input px-3 py-2 text-[16px] text-dc-normal outline-none"
                onKeyDown={(e) => {
                  if (e.key === "Escape") setEditing(false);
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void (async () => {
                      await onEdit?.(m.id, draft.trim());
                      setEditing(false);
                    })();
                  }
                }}
              />
              <p className="mt-1 text-[12px] text-dc-muted">
                escape to{" "}
                <button type="button" className="text-dc-link" onClick={() => setEditing(false)}>
                  cancel
                </button>{" "}
                · enter to{" "}
                <button
                  type="button"
                  className="text-dc-link"
                  onClick={() =>
                    void (async () => {
                      await onEdit?.(m.id, draft.trim());
                      setEditing(false);
                    })()
                  }
                >
                  save
                </button>
              </p>
            </div>
          ) : (
            <>
              {showText && m.content ? renderContent(m.content, hideUrls) : null}
              {m.embed && <Embed embed={m.embed} />}
              {images.map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={src}
                  src={src}
                  alt="GIF"
                  className="mt-1 max-h-[350px] w-auto max-w-[400px] cursor-pointer rounded-[8px] object-contain"
                />
              ))}
            </>
          )}
          {(m.reactions?.length || channelId) && !editing && (
            <div className="mt-1 flex gap-1">
              {m.reactions?.map((r) => (
                <button
                  key={r.emoji}
                  type="button"
                  onClick={() => onToggleReaction?.(m.id, r.emoji, !!r.me)}
                  className={cn(
                    "flex h-[22px] items-center gap-1.5 rounded-[8px] px-1.5 text-[14px] leading-none font-medium",
                    r.me
                      ? "bg-[rgba(88,101,242,0.15)] text-[#c9cdfb] ring-1 ring-dc-blurple"
                      : "bg-dc-modifier-hover text-dc-normal ring-1 ring-transparent hover:ring-[#4e5058]",
                  )}
                >
                  <span>{r.emoji}</span>
                  <span>{r.count}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  if (channelId) {
                    setReactTarget({ channelId, messageId: m.id });
                  }
                  openModal("emoji");
                }}
                className="hidden h-[22px] items-center rounded-[8px] bg-dc-modifier-hover px-2 text-dc-muted group-hover:flex hover:text-dc-normal"
              >
                <Smile className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


export function MessageList({
  messages,
  title,
  subtitle,
  isDm,
  avatar,
  channelId,
  onToggleReaction,
  onPin,
  onEdit,
  onDelete,
}: {
  messages: Message[];
  title: string;
  subtitle: string;
  isDm?: boolean | undefined;
  avatar?: string | undefined;
  channelId?: string | undefined;
  onToggleReaction?: ((messageId: string, emoji: string, me: boolean) => void) | undefined;
  onPin?: ((messageId: string, pinned: boolean) => void) | undefined;
  onEdit?: ((messageId: string, content: string) => Promise<void>) | undefined;
  onDelete?: ((messageId: string) => Promise<void>) | undefined;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight });
  }, [messages]);

  return (
    <div ref={ref} className="dc-scroll-fat flex-1 overflow-y-auto pb-6">
      <div className="px-4 pt-[68px] pb-4">
        {isDm && avatar ? (
          <img src={avatar} alt="" className="mb-2 h-20 w-20 rounded-full" />
        ) : (
          <div className="mb-2 flex h-[68px] w-[68px] items-center justify-center rounded-full bg-dc-input">
            <Hash className="h-10 w-10 text-dc-header" strokeWidth={2} />
          </div>
        )}
        <h1 className="text-[32px] leading-10 font-bold text-dc-header">{title}</h1>
        <p className="mt-2 text-[16px] leading-5 text-dc-muted">{subtitle}</p>
      </div>
      {messages.map((m, i) => {
        const prev = messages[i - 1];
        const grouped =
          !!prev &&
          prev.authorId === m.authorId &&
          !m.dayDivider &&
          !m.reply &&
          prev.time.split(", ")[0] === m.time.split(", ")[0];
        return (
          <div key={m.id} className="mt-[1.0625rem] first:mt-0">
            {m.dayDivider && (
              <div className="mx-4 mb-2 flex items-center">
                <span className="h-px flex-1 bg-dc-divider" />
                <span className="px-1 text-[12px] leading-[13px] font-semibold text-dc-faint">
                  {m.dayDivider}
                </span>
                <span className="h-px flex-1 bg-dc-divider" />
              </div>
            )}
            <div className={cn(grouped && "-mt-[1.0625rem]")}>
              <MessageRow
                m={m}
                grouped={grouped}
                channelId={channelId}
                onToggleReaction={onToggleReaction}
                onPin={onPin}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Composer({
  placeholder,
  onSend,
  channelId,
  canSend = true,
  denyReason,
  typingLabel,
  onTyping,
  onStopTyping,
}: {
  placeholder: string;
  onSend: (payload: string | SendPayload) => void;
  channelId?: string | undefined;
  canSend?: boolean;
  denyReason?: string | null;
  typingLabel?: string | null;
  onTyping?: () => void;
  onStopTyping?: () => void;
}) {
  const [value, setValue] = useState("");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { openModal, replyTo, setReplyTo, servers } = useDiscordApp();
  const blocked = !canSend || uploading;

  const mentionCandidates = (() => {
    if (!mentionOpen) return [] as { id: string; name: string; avatar: string; handle: string }[];
    const q = mentionQuery.toLowerCase();
    const server = servers.find((s) =>
      s.groups.some((g) => g.channels.some((c) => c.id === channelId)),
    );
    const ids = server?.memberGroups.flatMap((g) => g.userIds) ?? [];
    const users = ids
      .map((id) => getUser(id))
      .filter((u) => u.id !== "me")
      .filter(
        (u) =>
          !q ||
          u.name.toLowerCase().includes(q) ||
          (u.tag?.label ?? "").toLowerCase().includes(q),
      )
      .slice(0, 8)
      .map((u) => ({
        id: u.id,
        name: u.name,
        avatar: u.avatar,
        handle: u.tag?.label ?? u.name,
      }));
    const specials = ["everyone", "here"]
      .filter((s) => !q || s.includes(q))
      .map((s) => ({ id: s, name: s, avatar: "", handle: s }));
    return [...specials, ...users];
  })();

  const updateValueWithMentions = (next: string) => {
    setValue(next);
    const at = next.match(/(?:^|\s)@([A-Za-z0-9_.-]*)$/);
    if (at) {
      setMentionOpen(true);
      setMentionQuery(at[1] ?? "");
    } else {
      setMentionOpen(false);
      setMentionQuery("");
    }
  };

  const insertMention = (handle: string) => {
    setValue((v) =>
      v.replace(/(?:^|\s)@([A-Za-z0-9_.-]*)$/, (match) => {
        const prefix = match.startsWith("@") ? "" : (match[0] ?? "");
        return `${prefix}@${handle} `;
      }),
    );
    setMentionOpen(false);
    setMentionQuery("");
    inputRef.current?.focus();
  };

  useEffect(() => {
    const onInsert = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      if (typeof text === "string" && text) {
        setValue((v) => v + text);
      }
    };
    const onSendGif = (e: Event) => {
      const url = (e as CustomEvent<string>).detail;
      if (typeof url !== "string" || !url || blocked || !canSend) return;
      onSend({ content: url });
    };
    document.addEventListener("dc-composer-insert", onInsert);
    document.addEventListener("dc-composer-send", onSendGif);
    return () => {
      document.removeEventListener("dc-composer-insert", onInsert);
      document.removeEventListener("dc-composer-send", onSendGif);
    };
  }, [blocked, canSend, onSend]);

  const submit = async () => {
    if (blocked || !canSend) return;
    if (!value.trim() && !pendingFiles.length) return;
    const mediaIds: string[] = [];
    if (pendingFiles.length && channelId) {
      setUploading(true);
      try {
        for (const file of pendingFiles) {
          mediaIds.push(await uploadFile({ file, purpose: "attachment", channelId }));
        }
      } catch (e) {
        setUploading(false);
        console.error(e);
        return;
      }
      setUploading(false);
    }
    onSend({ content: value.trim(), attachment_media_ids: mediaIds });
    setValue("");
    setPendingFiles([]);
    onStopTyping?.();
  };
  return (
    <div className="shrink-0 px-4 pb-6">
      {typingLabel ? (
        <div className="mb-1 flex h-[18px] items-center gap-1.5 px-1 text-[12px] text-dc-muted">
          <span className="dc-typing-dots inline-flex gap-0.5" aria-hidden>
            <span className="h-1.5 w-1.5 rounded-full bg-dc-muted" />
            <span className="h-1.5 w-1.5 rounded-full bg-dc-muted" />
            <span className="h-1.5 w-1.5 rounded-full bg-dc-muted" />
          </span>
          <span>{typingLabel}</span>
        </div>
      ) : (
        <div className="mb-1 h-[18px]" />
      )}
      {replyTo && (
        <div className="mb-1 flex items-center justify-between rounded-t-[8px] bg-[#2b2d31] px-4 py-2 text-[14px] text-dc-muted">
          <span>
            Replying to <span className="font-semibold text-dc-header">{getUser(replyTo.authorId).name}</span>
          </span>
          <button type="button" onClick={() => setReplyTo(null)} className="hover:text-dc-header">
            ×
          </button>
        </div>
      )}
      {pendingFiles.length > 0 && (
        <div className="mb-1 flex flex-wrap gap-2 rounded-t-[8px] bg-[#2b2d31] px-3 py-2">
          {pendingFiles.map((f, i) => (
            <div key={`${f.name}-${i}`} className="relative">
              <img
                src={URL.createObjectURL(f)}
                alt={f.name}
                className="h-16 w-16 rounded object-cover"
              />
              <button
                type="button"
                className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-xs text-white"
                onClick={() => setPendingFiles((prev) => prev.filter((_, j) => j !== i))}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      {mentionOpen && mentionCandidates.length > 0 ? (
        <div className="mb-1 max-h-48 overflow-y-auto rounded-[8px] bg-[#2b2d31] py-1 shadow-lg">
          {mentionCandidates.map((u) => (
            <button
              key={u.id}
              type="button"
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-dc-blurple hover:text-white"
              onClick={() => insertMention(u.handle)}
            >
              {u.avatar ? <Avatar src={u.avatar} alt="" size={24} /> : <AtSign className="h-4 w-4" />}
              <span className="text-[14px] font-medium">{u.name}</span>
              {u.handle !== u.name ? (
                <span className="text-[12px] opacity-70">@{u.handle}</span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
      <div
        className={`flex items-center gap-4 bg-dc-input px-4 ${replyTo || pendingFiles.length || mentionOpen ? "rounded-b-[8px]" : "rounded-[8px]"} ${!canSend ? "opacity-70" : ""}`}
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          multiple
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            if (files.length) setPendingFiles((p) => [...p, ...files].slice(0, 5));
            e.target.value = "";
          }}
        />
        <button
          type="button"
          className="text-dc-muted hover:text-dc-normal disabled:opacity-50"
          title="Upload"
          disabled={!channelId || blocked}
          onClick={() => fileRef.current?.click()}
        >
          <PlusCircle className="h-6 w-6" strokeWidth={1.8} />
        </button>
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => {
            const next = e.target.value;
            updateValueWithMentions(next);
            if (canSend && next.trim()) onTyping?.();
            else onStopTyping?.();
          }}
          onBlur={() => onStopTyping?.()}
          onKeyDown={(e) => {
            if (mentionOpen && e.key === "Escape") {
              e.preventDefault();
              setMentionOpen(false);
              return;
            }
            if (mentionOpen && e.key === "Tab" && mentionCandidates[0]) {
              e.preventDefault();
              insertMention(mentionCandidates[0].handle);
              return;
            }
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void submit();
            }
          }}
          placeholder={
            !canSend
              ? denyReason || "You do not have permission to send messages in this channel."
              : uploading
                ? "Uploading…"
                : placeholder
          }
          disabled={blocked}
          className="h-11 flex-1 bg-transparent text-[16px] leading-[1.375rem] text-dc-normal placeholder:text-dc-faint focus:outline-none disabled:cursor-not-allowed"
        />
        <div className="flex items-center gap-4 text-dc-muted">
          <button type="button" className="hover:text-dc-normal" title="Gift Nitro" disabled={!canSend}>
            <Gift className="h-6 w-6" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => openModal("gif")}
            className="hover:text-dc-normal"
            title="GIF"
            disabled={!canSend}
          >
            <span className="text-[11px] font-black tracking-tight">GIF</span>
          </button>
          <button
            type="button"
            onClick={() => openModal("sticker")}
            className="hover:text-dc-normal"
            title="Stickers"
            disabled={!canSend}
          >
            <Sticker className="h-6 w-6" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => openModal("emoji")}
            className="hover:text-dc-normal"
            title="Emoji"
            disabled={!canSend}
          >
            <Smile className="h-6 w-6" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            className="hover:text-dc-normal"
            title="Mention"
            disabled={!canSend}
            onClick={() => {
              updateValueWithMentions(`${value}${value && !value.endsWith(" ") ? " " : ""}@`);
              inputRef.current?.focus();
            }}
          >
            <AtSign className="h-6 w-6" strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </div>
  );
}

