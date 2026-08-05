"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronRight, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export function VoiceInputMenu({
  open,
  onClose,
  anchorRef,
}: {
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedId, setSelectedId] = useState<string>("default");
  const [volume, setVolume] = useState(100);
  const [devicesOpen, setDevicesOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    void (async () => {
      try {
        const list = await navigator.mediaDevices.enumerateDevices();
        setDevices(list.filter((d) => d.kind === "audioinput"));
      } catch {
        setDevices([]);
      }
    })();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t)) return;
      if (anchorRef.current?.contains(t)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, anchorRef]);

  if (!open) return null;

  const selectedLabel =
    selectedId === "default"
      ? "Default"
      : devices.find((d) => d.deviceId === selectedId)?.label || "Default";

  return (
    <div
      ref={menuRef}
      className="absolute bottom-[calc(100%+10px)] right-0 z-[90] w-[300px] overflow-hidden rounded-[8px] bg-[#111214] py-2 shadow-[0_8px_16px_rgba(0,0,0,0.45)]"
    >
      <div className="relative px-2">
        <button
          type="button"
          onClick={() => setDevicesOpen((v) => !v)}
          className="flex w-full items-center rounded-[4px] px-2 py-1.5 text-left hover:bg-dc-blurple hover:text-white"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] leading-4 font-semibold text-dc-header group-hover:text-white">
              Input Device
            </span>
            <span className="block truncate text-[12px] leading-4 text-dc-muted">
              {selectedLabel}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 opacity-70" />
        </button>
        {devicesOpen ? (
          <div className="absolute top-0 left-[calc(100%+6px)] z-10 max-h-56 w-[260px] overflow-auto rounded-[8px] bg-[#111214] py-1 shadow-xl">
            <button
              type="button"
              onClick={() => {
                setSelectedId("default");
                setDevicesOpen(false);
              }}
              className={cn(
                "flex w-full px-3 py-2 text-left text-[14px] hover:bg-dc-blurple hover:text-white",
                selectedId === "default" ? "bg-dc-modifier-selected text-dc-header" : "text-dc-normal",
              )}
            >
              Default
            </button>
            {devices.map((d) => (
              <button
                key={d.deviceId}
                type="button"
                onClick={() => {
                  setSelectedId(d.deviceId);
                  setDevicesOpen(false);
                }}
                className={cn(
                  "flex w-full truncate px-3 py-2 text-left text-[14px] hover:bg-dc-blurple hover:text-white",
                  selectedId === d.deviceId
                    ? "bg-dc-modifier-selected text-dc-header"
                    : "text-dc-normal",
                )}
              >
                {d.label || "Microphone"}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <button
        type="button"
        className="mx-2 flex w-[calc(100%-16px)] items-center rounded-[4px] px-2 py-1.5 text-left hover:bg-dc-blurple hover:text-white"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] leading-4 font-semibold text-dc-header">
            Input Profile
          </span>
          <span className="block truncate text-[12px] leading-4 text-dc-muted">Standard</span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 opacity-70" />
      </button>

      <div className="my-2 h-px bg-white/6" />

      <div className="px-4 pb-2">
        <p className="mb-2 text-[12px] font-semibold text-dc-header">Input Volume</p>
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="dc-voice-slider h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#4e5058]"
            style={{
              background: `linear-gradient(to right, #5865f2 0%, #5865f2 ${volume}%, #4e5058 ${volume}%, #4e5058 100%)`,
            }}
          />
        </div>
      </div>

      <div className="my-1 h-px bg-white/6" />

      <Link
        href="/settings/voice"
        onClick={onClose}
        className="mx-2 flex items-center gap-2 rounded-[4px] px-2 py-2 text-[14px] font-medium text-dc-normal hover:bg-dc-blurple hover:text-white"
      >
        <Settings className="h-4 w-4" strokeWidth={2} />
        Voice Settings
      </Link>
    </div>
  );
}
