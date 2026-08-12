import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useDiscordApp } from "@/lib/discord-app-context";
import type { Server } from "@/lib/discord-data";
import { X, ChevronRight, Camera } from "lucide-react";

const templates = [
  { id: "friends", label: "Friends", emoji: "🎮" },
  { id: "study", label: "Study Group", emoji: "📚" },
  { id: "school", label: "School Club", emoji: "🎓" },
  { id: "local", label: "Local Community", emoji: "🌿" },
  { id: "artists", label: "Artists & Creators", emoji: "🎨" },
  { id: "gaming", label: "Gaming", emoji: "🕹️" },
];

export function CreateServerModal({
  onClose,
  startAt = "templates",
}: {
  onClose: () => void;
  startAt?: "templates" | "join" | "customize";
}) {
  const [step, setStep] = useState<"templates" | "customize" | "join">(startAt);
  const [name, setName] = useState("VIXITRI's server");
  const [invite, setInvite] = useState("");
  const { addServer, openModal } = useDiscordApp();
  const navigate = useNavigate();

  const create = () => {
    const id = `server-${Date.now()}`;
    const server: Server = {
      id,
      name: name.trim() || "New Server",
      icon: "",
      short: (name.trim() || "NS").slice(0, 2).toUpperCase(),
      color: "#5865f2",
      groups: [
        {
          id: "text",
          name: "Text Channels",
          channels: [
            { id: "general", name: "general", kind: "text" },
            { id: "lounge", name: "Lounge", kind: "voice" },
          ],
        },
      ],
      messages: {
        general: [
          {
            id: "welcome",
            authorId: "me",
            time: new Date().toLocaleString(),
            dayDivider: new Date().toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            }),
            content: "Welcome to your new server!",
          },
        ],
      },
      memberGroups: [{ name: "Online — 1", userIds: ["me"] }],
    };
    addServer(server);
    onClose();
    navigate({ to: "/channels/$serverId/$channelId", params: { serverId: id, channelId: "general" } });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="relative w-full max-w-[440px] overflow-hidden rounded-[8px] bg-[#313338] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 text-dc-muted hover:text-dc-header"
        >
          <X className="h-6 w-6" />
        </button>

        {step === "templates" && (
          <div className="flex max-h-[min(640px,90vh)] flex-col p-4 pt-6">
            <h2 className="text-center text-[24px] font-bold text-dc-header">Create Your Server</h2>
            <p className="mt-2 text-center text-[16px] leading-5 text-dc-muted">
              Your server is where you and your friends hang out. Make yours and start talking.
            </p>
            <div className="dc-scroll mt-4 flex-1 space-y-2 overflow-y-auto pr-1">
              {templates.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setName(`VIXITRI's ${t.label}`);
                    setStep("customize");
                  }}
                  className="flex h-[56px] w-full items-center gap-3 rounded-[8px] bg-[#2b2d31] px-4 text-left transition-colors hover:bg-[#1e1f22]"
                >
                  <span className="text-[28px]">{t.emoji}</span>
                  <span className="flex-1 text-[16px] font-bold text-dc-header">{t.label}</span>
                  <ChevronRight className="h-5 w-5 text-dc-muted" />
                </button>
              ))}
            </div>
            <div className="mt-4 border-t border-dc-divider pt-4 text-center">
              <p className="text-[20px] font-bold text-dc-header">Have an invite already?</p>
              <button
                type="button"
                onClick={() => setStep("join")}
                className="mt-3 h-10 w-full rounded-[3px] bg-[#4e5058] text-[14px] font-medium text-white hover:bg-[#6d6f78]"
              >
                Join a Server
              </button>
            </div>
          </div>
        )}

        {step === "customize" && (
          <div className="p-4 pt-6">
            <h2 className="text-center text-[24px] font-bold text-dc-header">Customize Your Server</h2>
            <p className="mt-2 text-center text-[14px] text-dc-muted">
              Give your new server a personality with a name and an icon. You can always change it later.
            </p>
            <div className="mx-auto mt-6 flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-dc-muted text-dc-muted">
              <Camera className="h-8 w-8" />
            </div>
            <label className="mt-6 block text-[12px] font-bold tracking-wide text-dc-header uppercase">
              Server Name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-[16px] text-dc-normal outline-none"
            />
            <div className="mt-6 flex justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep("templates")}
                className="h-10 px-4 text-[14px] font-medium text-dc-header hover:underline"
              >
                Back
              </button>
              <button
                type="button"
                onClick={create}
                className="h-10 rounded-[3px] bg-dc-blurple px-6 text-[14px] font-medium text-white hover:bg-dc-blurple-hover"
              >
                Create
              </button>
            </div>
          </div>
        )}

        {step === "join" && (
          <div className="p-4 pt-6">
            <h2 className="text-center text-[24px] font-bold text-dc-header">Join a Server</h2>
            <p className="mt-2 text-center text-[14px] text-dc-muted">
              Enter an invite below to join an existing server
            </p>
            <label className="mt-6 block text-[12px] font-bold tracking-wide text-dc-header uppercase">
              Invite Link
            </label>
            <input
              value={invite}
              onChange={(e) => setInvite(e.target.value)}
              placeholder="https://discord.gg/..."
              className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-[16px] text-dc-normal outline-none placeholder:text-dc-faint"
            />
            <p className="mt-2 text-[12px] text-dc-muted">
              Invites should look like discord.gg/hTKzmak, hTKzmak, or https://discord.gg/hTKzmak
            </p>
            <div className="mt-6 flex justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  openModal("create-server");
                  setStep("templates");
                }}
                className="h-10 px-4 text-[14px] font-medium text-dc-header hover:underline"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate({
                    to: "/channels/$serverId/$channelId",
                    params: { serverId: "hundredx", channelId: "verify" },
                  });
                }}
                className="h-10 rounded-[3px] bg-dc-blurple px-6 text-[14px] font-medium text-white hover:bg-dc-blurple-hover"
              >
                Join Server
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
