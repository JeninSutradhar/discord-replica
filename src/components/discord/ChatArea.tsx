import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { getUser, type Message, type Channel } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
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
  Bookmark,
  MessageSquarePlus,
  Link2,
  Forward,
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
}: {
  onReply: () => void;
}) {
  const { openModal } = useDiscordApp();
  return (
    <div className="absolute -top-4 right-4 hidden items-center rounded-[4px] border border-black/10 bg-[#313338] shadow-[0_0_0_1px_rgba(30,31,34,0.6)] group-hover:flex">
      {[
        { Icon: Link2, action: () => undefined },
        { Icon: MessageSquarePlus, action: () => openModal("threads") },
        { Icon: Bookmark, action: () => undefined },
        { Icon: Smile, action: () => openModal("emoji") },
        { Icon: Reply, action: onReply },
        { Icon: Forward, action: () => undefined },
        { Icon: MoreHorizontal, action: () => undefined },
      ].map(({ Icon, action }, i) => (
        <button
          key={i}
          type="button"
          onClick={action}
          className="flex h-8 w-8 items-center justify-center text-dc-muted transition-colors hover:bg-dc-modifier-hover hover:text-dc-header"
        >
          <Icon className="h-5 w-5" strokeWidth={1.8} />
        </button>
      ))}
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

function renderContent(text: string) {
  return text.split("\n").map((line, i) => (
    <p
      key={i}
      className="min-h-[1.375rem] text-[16px] leading-[1.375rem] whitespace-pre-wrap text-dc-normal"
    >
      {line.split(/(https?:\/\/\S+)/g).map((part, j) =>
        part.startsWith("http") ? (
          <a key={j} href={part} className="text-dc-link hover:underline">
            {part}
          </a>
        ) : (
          <span key={j}>{part}</span>
        ),
      )}
    </p>
  ));
}

function MessageRow({ m, grouped }: { m: Message; grouped: boolean }) {
  const author = getUser(m.authorId);
  const { setReplyTo, openProfile, openModal } = useDiscordApp();
  return (
    <div className="group relative px-4 py-0.5 hover:bg-[rgba(2,2,2,0.06)]">
      <MessageActions
        onReply={() =>
          setReplyTo({ messageId: m.id, authorId: m.authorId, text: m.content ?? "" })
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
          <button type="button" onClick={() => openProfile(author.id)}>
            <Avatar src={author.avatar} alt={author.name} size={40} className="mt-0.5" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          {(!grouped || m.reply) && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openProfile(author.id)}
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
            </div>
          )}
          {m.content && renderContent(m.content)}
          {m.embed && <Embed embed={m.embed} />}
          {m.image && (
            <img
              src={m.image}
              alt="attachment"
              className="mt-1 max-h-[350px] w-auto max-w-[550px] cursor-pointer rounded-[8px] object-cover"
            />
          )}
          {m.reactions && (
            <div className="mt-1 flex gap-1">
              {m.reactions.map((r) => (
                <button
                  key={r.emoji}
                  type="button"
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
                onClick={() => openModal("emoji")}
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
}: {
  messages: Message[];
  title: string;
  subtitle: string;
  isDm?: boolean | undefined;
  avatar?: string | undefined;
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
              <MessageRow m={m} grouped={grouped} />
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
}: {
  placeholder: string;
  onSend: (text: string) => void;
}) {
  const [value, setValue] = useState("");
  const { openModal, replyTo, setReplyTo } = useDiscordApp();
  const submit = () => {
    if (!value.trim()) return;
    onSend(value.trim());
    setValue("");
  };
  return (
    <div className="shrink-0 px-4 pb-6">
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
      <div className={`flex items-center gap-4 bg-dc-input px-4 ${replyTo ? "rounded-b-[8px]" : "rounded-[8px]"}`}>
        <button type="button" className="text-dc-muted hover:text-dc-normal" title="Upload">
          <PlusCircle className="h-6 w-6" strokeWidth={1.8} />
        </button>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder}
          className="h-11 flex-1 bg-transparent text-[16px] leading-[1.375rem] text-dc-normal placeholder:text-dc-faint focus:outline-none"
        />
        <div className="flex items-center gap-4 text-dc-muted">
          <button type="button" className="hover:text-dc-normal" title="Gift Nitro">
            <Gift className="h-6 w-6" strokeWidth={1.8} />
          </button>
          <button type="button" onClick={() => openModal("gif")} className="hover:text-dc-normal" title="GIF">
            <span className="text-[11px] font-black tracking-tight">GIF</span>
          </button>
          <button type="button" onClick={() => openModal("sticker")} className="hover:text-dc-normal" title="Stickers">
            <Sticker className="h-6 w-6" strokeWidth={1.8} />
          </button>
          <button type="button" onClick={() => openModal("emoji")} className="hover:text-dc-normal" title="Emoji">
            <Smile className="h-6 w-6" strokeWidth={1.8} />
          </button>
          <button type="button" className="hover:text-dc-normal" title="Mention">
            <AtSign className="h-6 w-6" strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </div>
  );
}
