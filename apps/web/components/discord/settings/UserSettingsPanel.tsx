"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Check, ChevronRight, Pencil, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProfileDto, UserSettingsDto } from "@/features/users/serialize";

type Props = {
  section: string;
  profile: ProfileDto;
  settings: UserSettingsDto;
  email?: string | null;
};

const nav = [
  {
    group: "User Settings",
    items: [
      { id: "my-account", label: "Account" },
      { id: "profiles", label: "Profiles" },
      { id: "privacy", label: "Privacy & Safety" },
    ],
  },
  {
    group: "Billing",
    items: [
      { id: "nitro", label: "Nitro" },
      { id: "server-boost", label: "Server Boost" },
    ],
  },
  {
    group: "App Settings",
    items: [
      { id: "appearance", label: "Appearance", badge: "NEW" },
      { id: "voice", label: "Voice & Video" },
      { id: "notifications", label: "Notifications" },
      { id: "keybinds", label: "Keybinds" },
    ],
  },
];

function Row({
  label,
  value,
  actionLabel = "Edit",
  onAction,
  reveal,
}: {
  label: string;
  value: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  reveal?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 border-b border-dc-divider py-4 last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">{label}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[16px] text-dc-header">
          {value}
          {reveal}
        </div>
      </div>
      {onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="h-8 shrink-0 rounded-[3px] bg-[#4e5058] px-4 text-[14px] font-medium text-white hover:bg-[#6d6f78]"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function UserSettingsPanel({ section, profile, settings, email }: Props) {
  const router = useRouter();
  const active = section === "account" ? "my-account" : section;
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [pronouns, setPronouns] = useState(profile.pronouns ?? "");
  const [accentColor, setAccentColor] = useState(profile.accent_color ?? "#5865f2");
  const [theme, setTheme] = useState(settings.theme);
  const [messageDisplay, setMessageDisplay] = useState(settings.message_display);
  const [status, setStatus] = useState(profile.status);
  const [customStatus, setCustomStatus] = useState(profile.custom_status ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(profile.avatar_url);
  const [editingField, setEditingField] = useState<"display" | "username" | null>(null);
  const [revealEmail, setRevealEmail] = useState(false);
  const [navQuery, setNavQuery] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const maskedEmail = email
    ? `${"*".repeat(Math.max(4, email.split("@")[0]?.length ?? 4))}@${email.split("@")[1] ?? "…"}`
    : "Not set";

  const uploadAvatar = async (file: File) => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const { uploadFile } = await import("@/features/uploads/clientUpload");
      const mediaId = await uploadFile({ file, purpose: "avatar" });
      const res = await fetch("/api/v1/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar_media_id: mediaId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to set avatar");
      setAvatarPreview(json.data?.avatar_url ?? avatarPreview);
      setMessage("Avatar updated");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Avatar upload failed");
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    const res = await fetch("/api/v1/users/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        display_name: displayName,
        bio: bio || null,
        pronouns: pronouns || null,
        accent_color: accentColor,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to save profile");
      return;
    }
    setEditingField(null);
    setMessage("Profile saved");
    router.refresh();
  };

  const saveSettings = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    const res = await fetch("/api/v1/users/me/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        theme,
        message_display: messageDisplay,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to save settings");
      return;
    }
    setMessage("Settings saved");
    router.refresh();
  };

  const saveStatus = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    const res = await fetch("/api/v1/users/me/status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        custom_status: customStatus || null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to save status");
      return;
    }
    setMessage("Status saved");
    router.refresh();
  };

  const logout = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const filteredNav = nav
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          !navQuery ||
          i.label.toLowerCase().includes(navQuery.toLowerCase()) ||
          g.group.toLowerCase().includes(navQuery.toLowerCase()),
      ),
    }))
    .filter((g) => g.items.length);

  return (
    <div className="fixed inset-0 z-[90] flex bg-[#313338] text-dc-normal">
      <aside className="dc-scroll flex w-[218px] shrink-0 flex-col items-end overflow-y-auto bg-[#2b2d31] py-15 pr-1.5 pl-5">
        <div className="w-[192px]">
          <div className="mb-4 flex items-center gap-2 px-1">
            <div className="h-10 w-10 overflow-hidden rounded-full bg-dc-blurple">
              {avatarPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold text-dc-header">{displayName}</p>
              <Link
                href="/settings/profiles"
                className="flex items-center gap-1 text-[12px] text-dc-muted hover:text-dc-header"
              >
                <Pencil className="h-3 w-3" /> Edit Profiles
              </Link>
            </div>
          </div>

          <div className="mb-3 flex h-8 items-center gap-2 rounded-[4px] bg-[#1e1f22] px-2">
            <Search className="h-3.5 w-3.5 text-dc-muted" />
            <input
              value={navQuery}
              onChange={(e) => setNavQuery(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent text-[14px] outline-none"
            />
          </div>

          {filteredNav.map((g) => (
            <div key={g.group} className="mb-4">
              <p className="mb-1 px-2.5 text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                {g.group}
              </p>
              {g.items.map((item) => (
                <Link
                  key={item.id}
                  href={item.id === "nitro" ? "/channels/nitro" : `/settings/${item.id}`}
                  className={cn(
                    "mb-0.5 flex items-center gap-2 rounded-[4px] px-2.5 py-1.5 text-[16px]",
                    active === item.id
                      ? "bg-dc-modifier-selected text-dc-header"
                      : "text-dc-muted hover:bg-dc-modifier-hover hover:text-dc-header",
                  )}
                >
                  <span className="truncate">{item.label}</span>
                  {"badge" in item && item.badge ? (
                    <span className="rounded-full bg-dc-blurple px-1.5 text-[10px] font-bold text-white">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              ))}
            </div>
          ))}
          <button
            type="button"
            onClick={() => void logout()}
            className="mb-0.5 w-full rounded-[4px] px-2.5 py-1.5 text-left text-[16px] text-dc-red hover:bg-dc-modifier-hover"
          >
            Log Out
          </button>
        </div>
      </aside>

      <main className="dc-scroll relative flex-1 overflow-y-auto px-10 py-15">
        <div className="mx-auto max-w-[740px]">
          {error ? <p className="mb-4 text-[14px] text-dc-red">{error}</p> : null}
          {message ? <p className="mb-4 text-[14px] text-dc-green">{message}</p> : null}

          {active === "my-account" ? (
            <div className="space-y-8">
              <h2 className="text-[20px] font-bold text-dc-header">Account Info</h2>

              <section className="rounded-[8px] bg-[#2b2d31] px-4">
                <Row
                  label="Display Name"
                  value={
                    editingField === "display" ? (
                      <input
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="h-8 w-full max-w-xs rounded bg-[#1e1f22] px-2 outline-none"
                        autoFocus
                      />
                    ) : (
                      displayName
                    )
                  }
                  actionLabel={editingField === "display" ? "Save" : "Edit"}
                  onAction={() => {
                    if (editingField === "display") void saveProfile();
                    else setEditingField("display");
                  }}
                />
                <Row label="Username" value={profile.username} />
                <Row
                  label="Email"
                  value={revealEmail && email ? email : maskedEmail}
                  reveal={
                    email ? (
                      <button
                        type="button"
                        onClick={() => setRevealEmail((v) => !v)}
                        className="text-[14px] text-dc-link hover:underline"
                      >
                        {revealEmail ? "Hide" : "Reveal"}
                      </button>
                    ) : null
                  }
                />
              </section>

              <section>
                <h3 className="mb-2 text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                  Password & Security
                </h3>
                <div className="rounded-[8px] bg-[#2b2d31] px-4">
                  <Row label="Password" value="••••••••••••" actionLabel="Edit" />
                  <button
                    type="button"
                    className="flex w-full items-center justify-between border-b border-dc-divider py-4 text-left last:border-0"
                  >
                    <div>
                      <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                        Multi-Factor Authentication
                      </p>
                      <p className="mt-1 text-[16px] text-dc-header">Set up</p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-dc-muted" />
                  </button>
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                  Account Standing
                </h3>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 rounded-[8px] bg-[#2b2d31] px-4 py-4 text-left hover:bg-dc-modifier-hover"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-dc-green/20 text-dc-green">
                    <Check className="h-5 w-5" strokeWidth={3} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-semibold text-dc-header">
                      Your account is all good
                    </span>
                    <span className="mt-0.5 block text-[14px] text-dc-muted">
                      Thanks for upholding Discord&apos;s Terms of Service and Community Guidelines.
                    </span>
                  </span>
                  <ChevronRight className="h-5 w-5 text-dc-muted" />
                </button>
              </section>

              <section className="space-y-3">
                <h3 className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                  Status
                </h3>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as typeof status)}
                  className="h-10 w-full rounded-[4px] bg-dc-input px-3 text-dc-normal outline-none"
                >
                  <option value="online">Online</option>
                  <option value="idle">Idle</option>
                  <option value="dnd">Do Not Disturb</option>
                  <option value="invisible">Invisible</option>
                </select>
                <input
                  value={customStatus}
                  onChange={(e) => setCustomStatus(e.target.value)}
                  maxLength={128}
                  placeholder="Custom status"
                  className="h-10 w-full rounded-[4px] bg-dc-input px-3 text-dc-normal outline-none"
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveStatus()}
                  className="h-9 rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white hover:bg-dc-blurple-hover disabled:opacity-60"
                >
                  Save Status
                </button>
              </section>
            </div>
          ) : active === "profiles" ? (
            <div className="space-y-8">
              <h2 className="text-[20px] font-bold text-dc-header">Profiles</h2>
              <div className="overflow-hidden rounded-[8px] bg-[#1e1f22]">
                <div className="h-24" style={{ backgroundColor: accentColor }} />
                <div className="relative px-4 pb-4">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="-mt-10 mb-2 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-[#1e1f22] bg-dc-blurple text-[28px] font-bold text-white"
                    title="Change avatar"
                  >
                    {avatarPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
                    ) : (
                      displayName.slice(0, 1).toUpperCase()
                    )}
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadAvatar(f);
                      e.target.value = "";
                    }}
                  />
                  <p
                    className="text-[20px] font-extrabold tracking-wide text-dc-header uppercase italic"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {displayName}
                  </p>
                  <p className="text-dc-muted">@{profile.username}</p>
                </div>
              </div>

              <section className="space-y-3">
                <label className="block text-[12px] font-bold text-dc-muted uppercase">
                  Display Name
                </label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="h-10 w-full rounded-[4px] bg-dc-input px-3 text-dc-normal outline-none"
                />
                <label className="block text-[12px] font-bold text-dc-muted uppercase">Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={190}
                  rows={3}
                  placeholder="What's your villain origin story?"
                  className="w-full rounded-[4px] bg-dc-input px-3 py-2 text-dc-normal outline-none"
                />
                <label className="block text-[12px] font-bold text-dc-muted uppercase">
                  Pronouns
                </label>
                <input
                  value={pronouns}
                  onChange={(e) => setPronouns(e.target.value)}
                  className="h-10 w-full rounded-[4px] bg-dc-input px-3 text-dc-normal outline-none"
                />
                <label className="block text-[12px] font-bold text-dc-muted uppercase">
                  Banner / Accent Color
                </label>
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-10 w-20 cursor-pointer rounded bg-transparent"
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveProfile()}
                  className="h-9 rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white hover:bg-dc-blurple-hover disabled:opacity-60"
                >
                  Save Profile
                </button>
              </section>
            </div>
          ) : active === "appearance" ? (
            <section className="space-y-3">
              <h2 className="text-[20px] font-bold text-dc-header">Appearance</h2>
              <label className="mt-6 block text-[12px] font-bold text-dc-muted uppercase">
                Theme
              </label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="h-10 w-full rounded-[4px] bg-dc-input px-3 text-dc-normal outline-none"
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
                <option value="sync">Sync with computer</option>
              </select>
              <label className="block text-[12px] font-bold text-dc-muted uppercase">
                Message Display
              </label>
              <select
                value={messageDisplay}
                onChange={(e) => setMessageDisplay(e.target.value)}
                className="h-10 w-full rounded-[4px] bg-dc-input px-3 text-dc-normal outline-none"
              >
                <option value="cozy">Cozy</option>
                <option value="compact">Compact</option>
              </select>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveSettings()}
                className="h-9 rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white hover:bg-dc-blurple-hover disabled:opacity-60"
              >
                Save Settings
              </button>
            </section>
          ) : active === "keybinds" ? (
            <div>
              <h2 className="text-[20px] font-bold text-dc-header">Keybinds</h2>
              <div className="mt-4 space-y-2">
                {[
                  ["Open User Settings", "Ctrl/⌘ + ,"],
                  ["Quick Switcher", "Ctrl/⌘ + K"],
                  ["Toggle Pins", "Ctrl/⌘ + P"],
                  ["Create or Join Server", "Ctrl/⌘ + Shift + N"],
                ].map(([a, k]) => (
                  <div
                    key={a}
                    className="flex items-center justify-between rounded-[4px] bg-[#2b2d31] px-3 py-2"
                  >
                    <span>{a}</span>
                    <kbd className="rounded bg-[#1e1f22] px-2 py-1 text-[12px] text-dc-muted">
                      {k}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <h2 className="text-[20px] font-bold text-dc-header capitalize">
                {active.replace(/-/g, " ")}
              </h2>
              <p className="mt-4 text-dc-muted">This settings section is coming soon.</p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => router.push("/channels/@me")}
          className="absolute top-15 right-10 flex flex-col items-center gap-1 text-dc-muted hover:text-dc-header"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-dc-muted">
            <X className="h-5 w-5" />
          </span>
          <span className="text-[13px] font-semibold">ESC</span>
        </button>
      </main>
    </div>
  );
}
