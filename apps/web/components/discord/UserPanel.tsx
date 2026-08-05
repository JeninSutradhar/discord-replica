"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useDiscordApp } from "@/lib/discord-app-context";
import type { Status } from "@/lib/discord-data";
import { Avatar, statusColor } from "./primitives";
import { VoiceInputMenu } from "./voice/VoiceInputMenu";
import {
  Mic,
  MicOff,
  Headphones,
  HeadphoneOff,
  Settings,
  ChevronDown,
  ChevronRight,
  PhoneOff,
  Signal,
  Pencil,
  Users,
  Copy,
  Video,
  ScreenShare,
  AudioLines,
} from "lucide-react";
import { cn } from "@/lib/utils";

const statuses: { id: Status; api: string; label: string }[] = [
  { id: "online", api: "online", label: "Online" },
  { id: "idle", api: "idle", label: "Idle" },
  { id: "dnd", api: "dnd", label: "Do Not Disturb" },
  { id: "offline", api: "invisible", label: "Invisible" },
];

function UserControlPopout({
  onClose,
  onOpenStatus,
}: {
  onClose: () => void;
  onOpenStatus: () => void;
}) {
  const { me, myStatus, setMyStatus, customStatus, openProfile } = useDiscordApp();
  const [statusOpen, setStatusOpen] = useState(false);
  const display = me ?? { id: "me", name: "User", avatar: "", status: myStatus };
  const username = display.tag?.label ?? display.name.toLowerCase().replace(/\s+/g, "");

  const pickStatus = async (s: (typeof statuses)[number]) => {
    setMyStatus(s.id);
    setStatusOpen(false);
    await fetch("/api/v1/users/me/status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: s.api,
        custom_status: customStatus || null,
      }),
    });
  };

  const copyId = async () => {
    if (display.id && display.id !== "me") {
      await navigator.clipboard.writeText(display.id);
    }
    onClose();
  };

  return (
    <div className="absolute bottom-[calc(100%+8px)] left-0 z-[80] w-[340px]">
      <div className="overflow-hidden rounded-[8px] bg-[#111214] shadow-[0_8px_16px_rgba(0,0,0,0.4)]">
        <div
          className="h-[60px]"
          style={{ backgroundColor: display.banner ?? display.color ?? "#1e1f22" }}
        />
        <div className="relative px-4 pb-3">
          <div className="-mt-10 flex items-end gap-2">
            <div className="rounded-full border-[6px] border-[#111214]">
              <Avatar
                src={display.avatar}
                alt={display.name}
                size={72}
                status={myStatus}
                ring="#111214"
              />
            </div>
            {(customStatus || display.activity) && (
              <div className="mb-2 max-w-[170px] rounded-[12px] bg-[#2b2d31] px-2.5 py-1.5 text-[13px] leading-4 text-dc-normal shadow-sm">
                {customStatus || display.activity}
              </div>
            )}
          </div>

          <h2
            className="mt-3 text-[20px] leading-6 font-extrabold tracking-wide text-dc-header uppercase italic"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {display.name}
          </h2>
          <div className="mt-0.5 flex items-center gap-2">
            <p className="text-[14px] text-dc-muted">{username}</p>
            {display.tag?.kind === "badge" ? (
              <span className="rounded-[3px] border border-[#f0b232]/60 bg-[#3f4147] px-1.5 py-0.5 text-[10px] font-bold text-[#f0b232]">
                ★
              </span>
            ) : null}
          </div>

          <div className="mt-3 space-y-0.5 rounded-[8px] bg-[#2b2d31] p-1.5">
            <Link
              href="/settings/profiles"
              onClick={onClose}
              className="flex h-9 w-full items-center gap-2 rounded-[4px] px-2 text-[14px] font-medium text-dc-normal hover:bg-dc-blurple hover:text-white"
            >
              <Pencil className="h-4 w-4" />
              Edit Profile
              <ChevronRight className="ml-auto h-4 w-4 opacity-70" />
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setStatusOpen((v) => !v)}
                className="flex h-9 w-full items-center gap-2 rounded-[4px] px-2 text-[14px] font-medium text-dc-normal hover:bg-dc-blurple hover:text-white"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: statusColor[myStatus] }}
                />
                {statuses.find((s) => s.id === myStatus)?.label ?? "Online"}
                <ChevronRight className="ml-auto h-4 w-4 opacity-70" />
              </button>
              {statusOpen ? (
                <div className="absolute top-0 left-[calc(100%+6px)] z-10 w-[220px] overflow-hidden rounded-[8px] bg-[#111214] py-1 shadow-xl">
                  {statuses.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => void pickStatus(s)}
                      className={cn(
                        "flex w-full items-center gap-2 px-3 py-2 text-left text-[14px] hover:bg-dc-blurple hover:text-white",
                        myStatus === s.id
                          ? "bg-dc-modifier-selected text-dc-header"
                          : "text-dc-normal",
                      )}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: statusColor[s.id] }}
                      />
                      {s.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setStatusOpen(false);
                      onOpenStatus();
                    }}
                    className="flex w-full items-center gap-2 border-t border-dc-divider px-3 py-2 text-left text-[14px] text-dc-normal hover:bg-dc-blurple hover:text-white"
                  >
                    Custom Status…
                  </button>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => {
                openProfile(display.id === "me" ? (me?.id ?? null) : display.id);
                onClose();
              }}
              className="flex h-9 w-full items-center gap-2 rounded-[4px] px-2 text-[14px] font-medium text-dc-normal hover:bg-dc-blurple hover:text-white"
            >
              <Users className="h-4 w-4" />
              View Profile
              <ChevronRight className="ml-auto h-4 w-4 opacity-70" />
            </button>

            <button
              type="button"
              onClick={() => void copyId()}
              className="flex h-9 w-full items-center gap-2 rounded-[4px] px-2 text-[14px] font-medium text-dc-normal hover:bg-dc-blurple hover:text-white"
            >
              <Copy className="h-4 w-4" />
              Copy User ID
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function VoiceActionBtn({
  title,
  onClick,
  danger,
  active,
  children,
}: {
  title: string;
  onClick?: () => void;
  danger?: boolean;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "flex h-8 flex-1 items-center justify-center rounded-[4px] transition-colors",
        danger
          ? "bg-[#ed4245] text-white hover:bg-[#c03537]"
          : active
            ? "bg-[#23a559]/25 text-[#23a559] hover:bg-[#23a559]/35"
            : "bg-[#1e1f22] text-dc-muted hover:bg-[#2b2d31] hover:text-dc-header",
      )}
    >
      {children}
    </button>
  );
}

export function UserPanel() {
  const {
    me,
    muted,
    deafened,
    setMuted,
    setDeafened,
    voiceChannel,
    voiceLinkStatus,
    voiceError,
    leaveVoice,
    cameraEnabled,
    screenSharing,
    setCameraEnabled,
    setScreenSharing,
    servers,
    openModal,
    customStatus,
    myStatus,
  } = useDiscordApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [micMenuOpen, setMicMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const micGroupRef = useRef<HTMLDivElement>(null);

  const display = me ?? {
    id: "me",
    name: "…",
    avatar: "",
    status: myStatus,
  };
  const username = display.tag?.label;

  const voiceServer = voiceChannel
    ? servers.find((s) => s.id === voiceChannel.serverId)
    : null;
  const voiceCh = voiceServer?.groups
    .flatMap((g) => g.channels)
    .find((c) => c.id === voiceChannel?.channelId);

  const voiceStatusLabel =
    voiceLinkStatus === "connecting"
      ? "Voice Connecting…"
      : voiceLinkStatus === "error"
        ? "Voice Error"
        : voiceLinkStatus === "connected"
          ? "Voice Connected"
          : "Voice Connecting…";
  const voiceStatusColor =
    voiceLinkStatus === "connected"
      ? "text-[#23a559]"
      : voiceLinkStatus === "error"
        ? "text-dc-red"
        : "text-dc-muted";

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <div className="relative shrink-0 bg-[#232428]" ref={rootRef}>
      {voiceChannel && voiceCh && (
        <div className="border-b border-black/20 px-2 pt-2 pb-1.5">
          <div className="mb-1.5 flex items-start gap-2 px-1">
            <Signal className={cn("mt-0.5 h-4 w-4 shrink-0", voiceStatusColor)} strokeWidth={2.2} />
            <div className="min-w-0 flex-1">
              <p className={cn("truncate text-[14px] leading-[18px] font-semibold", voiceStatusColor)}>
                {voiceStatusLabel}
              </p>
              <p className="truncate text-[12px] leading-[14px] text-dc-muted">
                {voiceError ?? `${voiceCh.name} / ${voiceServer?.name}`}
              </p>
            </div>
          </div>
          <div className="flex gap-2 px-0.5">
            <VoiceActionBtn
              title={cameraEnabled ? "Turn Off Camera" : "Turn On Camera"}
              active={cameraEnabled}
              onClick={() => setCameraEnabled(!cameraEnabled)}
            >
              <Video className="h-5 w-5" strokeWidth={1.9} />
            </VoiceActionBtn>
            <VoiceActionBtn
              title={screenSharing ? "Stop Sharing" : "Share Your Screen"}
              active={screenSharing}
              onClick={() => setScreenSharing(!screenSharing)}
            >
              <ScreenShare className="h-5 w-5" strokeWidth={1.9} />
            </VoiceActionBtn>
            <VoiceActionBtn title="Soundboard">
              <AudioLines className="h-5 w-5" strokeWidth={1.9} />
            </VoiceActionBtn>
            <VoiceActionBtn title="Disconnect" danger onClick={leaveVoice}>
              <PhoneOff className="h-5 w-5" strokeWidth={1.9} />
            </VoiceActionBtn>
          </div>
        </div>
      )}

      <div className="flex h-[52px] items-center gap-1 px-2">
        <button
          type="button"
          onClick={() => {
            setMicMenuOpen(false);
            setMenuOpen((v) => !v);
          }}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-[4px] px-1 py-1 transition-colors hover:bg-dc-modifier-hover"
        >
          <Avatar
            src={display.avatar}
            alt={display.name}
            size={32}
            status={myStatus}
            ring="#232428"
          />
          <span className="min-w-0 text-left">
            <span className="block truncate text-[14px] leading-[18px] font-semibold text-dc-header">
              {display.name}
            </span>
            <span className="block truncate text-[12px] leading-[13px] text-dc-muted">
              {customStatus || username || display.activity || ""}
            </span>
          </span>
        </button>

        <div className="relative flex shrink-0 items-center" ref={micGroupRef}>
          <div
            className={cn(
              "flex items-stretch overflow-hidden rounded-[4px]",
              muted ? "bg-[rgba(242,63,67,0.1)]" : "",
            )}
          >
            <button
              type="button"
              onClick={() => setMuted(!muted)}
              className={cn(
                "flex h-8 w-8 items-center justify-center transition-colors hover:bg-dc-modifier-hover",
                muted ? "text-dc-red" : "text-dc-muted hover:text-dc-normal",
              )}
              title={muted ? "Unmute" : "Mute"}
            >
              {muted ? (
                <MicOff className="h-5 w-5" strokeWidth={1.9} />
              ) : (
                <Mic className="h-5 w-5" strokeWidth={1.9} />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setMicMenuOpen((v) => !v);
              }}
              className={cn(
                "flex h-8 w-4 items-center justify-center transition-colors hover:bg-dc-modifier-hover",
                muted ? "text-dc-red" : "text-dc-muted hover:text-dc-normal",
              )}
              title="Input settings"
              aria-expanded={micMenuOpen}
            >
              <ChevronDown
                className={cn("h-3 w-3 transition-transform", micMenuOpen && "rotate-180")}
                strokeWidth={3}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setDeafened(!deafened)}
            className={cn(
              "ml-0.5 flex h-8 w-8 items-center justify-center rounded-[4px] transition-colors hover:bg-dc-modifier-hover",
              deafened
                ? "bg-[rgba(242,63,67,0.1)] text-dc-red"
                : "text-dc-muted hover:text-dc-normal",
            )}
            title={deafened ? "Undeafen" : "Deafen"}
          >
            {deafened ? (
              <HeadphoneOff className="h-5 w-5" strokeWidth={1.9} />
            ) : (
              <Headphones className="h-5 w-5" strokeWidth={1.9} />
            )}
          </button>

          <Link
            href="/settings/my-account"
            className="flex h-8 w-8 items-center justify-center rounded-[4px] text-dc-muted transition-colors hover:bg-dc-modifier-hover hover:text-dc-normal"
            title="User Settings"
          >
            <Settings className="h-5 w-5" strokeWidth={1.9} />
          </Link>

          <VoiceInputMenu
            open={micMenuOpen}
            onClose={() => setMicMenuOpen(false)}
            anchorRef={micGroupRef}
          />
        </div>
      </div>

      {menuOpen ? (
        <UserControlPopout
          onClose={() => setMenuOpen(false)}
          onOpenStatus={() => {
            setMenuOpen(false);
            openModal("status");
          }}
        />
      ) : null}
    </div>
  );
}
