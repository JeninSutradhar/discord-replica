import { useRouter } from "next/navigation";

import { useRef, useState } from "react";
import { useDiscordApp } from "@/lib/discord-app-context";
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
  const [name, setName] = useState("My server");
  const [invite, setInvite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState<string | null>(null);
  const iconRef = useRef<HTMLInputElement>(null);
  const { refreshServers, openModal } = useDiscordApp();
  const router = useRouter();

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      let icon_media_id: string | undefined;
      if (iconFile) {
        const { uploadFile } = await import("@/features/uploads/clientUpload");
        icon_media_id = await uploadFile({ file: iconFile, purpose: "server_icon" });
      }
      const res = await fetch("/api/v1/servers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || "New Server",
          ...(icon_media_id ? { icon_media_id } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error?.message ?? "Failed to create server");
        return;
      }
      await refreshServers();
      onClose();
      router.push(
        `/channels/${json.data.server.id}/${json.data.default_channel_id}`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create server");
    } finally {
      setBusy(false);
    }
  };

  const join = async () => {
    setBusy(true);
    setError(null);
    try {
      const code = invite.trim().replace(/^.*\//, "");
      const res = await fetch(`/api/v1/invites/${encodeURIComponent(code)}/redeem`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error?.message ?? "Failed to join");
        return;
      }
      await refreshServers();
      onClose();
      const { server_id, channel_id } = json.data;
      if (channel_id) router.push(`/channels/${server_id}/${channel_id}`);
      else router.push(`/channels/${server_id}`);
    } finally {
      setBusy(false);
    }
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
            <div className="mx-auto mt-6">
              <input
                ref={iconRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setIconFile(f);
                  setIconPreview(f ? URL.createObjectURL(f) : null);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => iconRef.current?.click()}
                className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-dc-muted text-dc-muted"
              >
                {iconPreview ? (
                  <img src={iconPreview} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Camera className="h-8 w-8" />
                )}
              </button>
            </div>
            <label className="mt-6 block text-[12px] font-bold tracking-wide text-dc-header uppercase">
              Server Name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-[16px] text-dc-normal outline-none"
            />
            {error ? <p className="mt-3 text-center text-[14px] text-dc-red">{error}</p> : null}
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
                onClick={() => void create()}
                disabled={busy}
                className="h-10 rounded-[3px] bg-dc-blurple px-6 text-[14px] font-medium text-white hover:bg-dc-blurple-hover disabled:opacity-60"
              >
                {busy ? "Creating…" : "Create"}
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
            {error ? <p className="mt-3 text-center text-[14px] text-dc-red">{error}</p> : null}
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
                onClick={() => void join()}
                disabled={busy || !invite.trim()}
                className="h-10 rounded-[3px] bg-dc-blurple px-6 text-[14px] font-medium text-white hover:bg-dc-blurple-hover disabled:opacity-60"
              >
                {busy ? "Joining…" : "Join Server"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
