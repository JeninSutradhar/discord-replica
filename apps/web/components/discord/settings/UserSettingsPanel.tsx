"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Accessibility,
  Bell,
  Check,
  ChevronRight,
  CreditCard,
  Gift,
  Keyboard,
  Mic,
  Pencil,
  Search,
  Shield,
  Sparkles,
  User as UserIcon,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProfileDto, UserSettingsDto } from "@/features/users/serialize";
import { useDiscordApp } from "@/lib/discord-app-context";
import { resolveAvatarUrl } from "@/features/uploads/avatar";
import { EditProfileView } from "./EditProfileView";
import { createClient } from "@/lib/supabase/client";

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
      { id: "my-account", label: "Account", icon: UserIcon },
      { id: "privacy", label: "Data & Privacy", icon: Shield },
      { id: "notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    group: "Billing",
    items: [
      { id: "nitro", label: "Nitro", icon: Sparkles },
      { id: "server-boost", label: "Server Boost", icon: Gift },
      { id: "billing", label: "Billing", icon: CreditCard },
    ],
  },
  {
    group: "App Settings",
    items: [
      { id: "appearance", label: "Appearance", icon: Accessibility, badge: "NEW" },
      { id: "voice", label: "Voice & Video", icon: Mic },
      { id: "keybinds", label: "Keybinds", icon: Keyboard },
    ],
  },
];

function Row({
  label,
  value,
  actionLabel = "Edit",
  onAction,
  reveal,
  chevron,
}: {
  label: string;
  value: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  reveal?: React.ReactNode;
  chevron?: boolean;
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
        chevron ? (
          <button type="button" onClick={onAction} className="text-dc-muted hover:text-dc-header">
            <ChevronRight className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onAction}
            className="h-8 shrink-0 rounded-[3px] bg-[#4e5058] px-4 text-[14px] font-medium text-white hover:bg-[#6d6f78]"
          >
            {actionLabel}
          </button>
        )
      ) : null}
    </div>
  );
}

function maskPhone(phone: string | null | undefined) {
  if (!phone) return "Not set";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "*********";
  return `${"*".repeat(Math.max(5, digits.length - 4))}${digits.slice(-4)}`;
}

export function UserSettingsPanel({ section, profile, settings, email }: Props) {
  const router = useRouter();
  const { updateMe } = useDiscordApp();
  const initialEdit = section === "profiles" || section === "profile";
  const [editProfile, setEditProfile] = useState(initialEdit);
  const active = section === "account" ? "my-account" : section === "profiles" ? "my-account" : section;

  const [displayName, setDisplayName] = useState(profile.display_name);
  const [username, setUsername] = useState(profile.username);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [theme, setTheme] = useState(settings.theme);
  const [messageDisplay, setMessageDisplay] = useState(settings.message_display);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(profile.avatar_url);
  const [editingField, setEditingField] = useState<
    "display" | "username" | "phone" | "password" | null
  >(null);
  const [revealEmail, setRevealEmail] = useState(false);
  const [revealPhone, setRevealPhone] = useState(false);
  const [navQuery, setNavQuery] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    setEditProfile(section === "profiles" || section === "profile");
  }, [section]);

  const maskedEmail = email
    ? `${"*".repeat(Math.max(4, email.split("@")[0]?.length ?? 4))}@${email.split("@")[1] ?? "…"}`
    : "Not set";

  const openEditProfile = () => {
    setEditProfile(true);
    router.replace("/settings/profiles");
  };

  const closeEditProfile = () => {
    setEditProfile(false);
    router.replace("/settings/my-account");
  };

  const closeSettings = () => {
    router.push("/channels/@me");
  };

  const saveField = async (body: Record<string, unknown>) => {
    setSaving(true);
    setError(null);
    setMessage(null);
    const res = await fetch("/api/v1/users/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to save");
      return false;
    }
    setEditingField(null);
    setMessage("Saved");
    if (json.data?.display_name) {
      updateMe({
        name: json.data.display_name,
        ...(json.data.avatar_url
          ? { avatar: resolveAvatarUrl(json.data.avatar_url, json.data.username) }
          : {}),
      });
      setDisplayName(json.data.display_name);
    }
    if (json.data?.username) setUsername(json.data.username);
    if (json.data?.phone !== undefined) setPhone(json.data.phone ?? "");
    if (json.data?.avatar_url) setAvatarPreview(json.data.avatar_url);
    router.refresh();
    return true;
  };

  const savePassword = async () => {
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { error: pwError } = await supabase.auth.updateUser({ password: newPassword });
    setSaving(false);
    if (pwError) {
      setError(pwError.message);
      return;
    }
    setNewPassword("");
    setConfirmPassword("");
    setEditingField(null);
    setMessage("Password updated");
  };

  const saveSettings = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    const res = await fetch("/api/v1/users/me/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme, message_display: messageDisplay }),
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
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-0 sm:p-3">
      <div className="relative flex h-full w-full max-h-[100vh] max-w-[1280px] overflow-hidden rounded-none bg-[#313338] text-dc-normal shadow-2xl sm:max-h-[calc(100vh-24px)] sm:rounded-[12px]">
        <aside className="dc-scroll flex w-[218px] shrink-0 flex-col items-end overflow-y-auto bg-[#2b2d31] py-10 pr-1.5 pl-5">
          <div className="w-[192px]">
            <div className="mb-4 flex items-center gap-2.5 px-1">
              <div className="h-10 w-10 overflow-hidden rounded-full bg-dc-blurple">
                {avatarPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-[14px] font-bold text-white">
                    {displayName.slice(0, 1).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-bold tracking-wide text-dc-header uppercase">
                  {displayName}
                </p>
                <button
                  type="button"
                  onClick={openEditProfile}
                  className="mt-0.5 flex items-center gap-1 text-[12px] text-dc-muted hover:text-dc-header"
                >
                  <Pencil className="h-3 w-3" /> Edit Profiles
                </button>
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
                {g.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.id}
                      href={item.id === "nitro" ? "/channels/nitro" : `/settings/${item.id}`}
                      onClick={() => setEditProfile(false)}
                      className={cn(
                        "mb-0.5 flex items-center gap-2 rounded-[4px] px-2.5 py-1.5 text-[16px]",
                        !editProfile && active === item.id
                          ? "bg-dc-modifier-selected text-dc-header"
                          : "text-dc-muted hover:bg-dc-modifier-hover hover:text-dc-header",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0 opacity-80" strokeWidth={1.75} />
                      <span className="truncate">{item.label}</span>
                      {"badge" in item && item.badge ? (
                        <span className="rounded-full bg-dc-blurple px-1.5 text-[10px] font-bold text-white">
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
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

        <main className="dc-scroll relative flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="dc-scroll relative flex-1 overflow-y-auto px-8 py-10">
            {error && !editProfile ? (
              <p className="mb-4 text-[14px] text-dc-red">{error}</p>
            ) : null}
            {message && !editProfile ? (
              <p className="mb-4 text-[14px] text-dc-green">{message}</p>
            ) : null}

            {editProfile ? (
              <EditProfileView profile={profile} onCloseEdit={closeEditProfile} />
            ) : active === "my-account" ? (
              <div className="mx-auto max-w-[740px] space-y-8">
                <h2 className="text-[20px] font-bold text-dc-header">Account</h2>

                <section>
                  <h3 className="mb-2 text-[16px] font-bold text-dc-header">Account Info</h3>
                  <div className="rounded-[8px] bg-[#2b2d31] px-4">
                    <Row
                      label="Username"
                      value={
                        editingField === "username" ? (
                          <input
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="h-8 w-full max-w-xs rounded bg-[#1e1f22] px-2 outline-none"
                            autoFocus
                          />
                        ) : (
                          username
                        )
                      }
                      actionLabel={editingField === "username" ? "Save" : "Edit"}
                      onAction={() => {
                        if (editingField === "username") void saveField({ username });
                        else setEditingField("username");
                      }}
                    />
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
                        if (editingField === "display") void saveField({ display_name: displayName });
                        else setEditingField("display");
                      }}
                    />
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
                    <Row
                      label="Phone Number"
                      value={
                        editingField === "phone" ? (
                          <input
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+1 555 000 0000"
                            className="h-8 w-full max-w-xs rounded bg-[#1e1f22] px-2 outline-none"
                            autoFocus
                          />
                        ) : revealPhone && phone ? (
                          phone
                        ) : (
                          maskPhone(phone)
                        )
                      }
                      reveal={
                        phone && editingField !== "phone" ? (
                          <button
                            type="button"
                            onClick={() => setRevealPhone((v) => !v)}
                            className="text-[14px] text-dc-link hover:underline"
                          >
                            {revealPhone ? "Hide" : "Reveal"}
                          </button>
                        ) : null
                      }
                      actionLabel={editingField === "phone" ? "Save" : "Edit"}
                      onAction={() => {
                        if (editingField === "phone") void saveField({ phone: phone || null });
                        else setEditingField("phone");
                      }}
                    />
                  </div>
                </section>

                <section>
                  <h3 className="mb-2 text-[16px] font-bold text-dc-header">Password & Security</h3>
                  <div className="rounded-[8px] bg-[#2b2d31] px-4">
                    {editingField === "password" ? (
                      <div className="space-y-3 py-4">
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="New password"
                          className="h-10 w-full rounded bg-[#1e1f22] px-3 outline-none"
                        />
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm password"
                          className="h-10 w-full rounded bg-[#1e1f22] px-3 outline-none"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void savePassword()}
                            className="h-8 rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white disabled:opacity-60"
                          >
                            Save Password
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingField(null)}
                            className="h-8 rounded-[3px] bg-[#4e5058] px-4 text-[14px] text-white"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <Row
                        label="Password"
                        value="••••••••••••"
                        onAction={() => setEditingField("password")}
                      />
                    )}
                    <button
                      type="button"
                      className="flex w-full items-center justify-between border-b border-dc-divider py-4 text-left"
                    >
                      <div>
                        <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                          Multi-Factor Authentication
                        </p>
                        <p className="mt-1 text-[16px] text-dc-header">Set up</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-dc-muted" />
                    </button>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between py-4 text-left"
                    >
                      <div>
                        <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                          Logged-in Devices
                        </p>
                        <p className="mt-1 text-[16px] text-dc-header">This device</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-dc-muted" />
                    </button>
                  </div>
                </section>

                <section>
                  <h3 className="mb-2 text-[16px] font-bold text-dc-header">Account Standing</h3>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-[8px] bg-[#2b2d31] px-4 py-4 text-left hover:bg-dc-modifier-hover"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-dc-green/20 text-dc-green">
                      <Check className="h-5 w-5" strokeWidth={3} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16px] font-semibold text-dc-header">
                        Your account is all good.
                      </span>
                      <span className="mt-0.5 block text-[14px] text-dc-muted">
                        Thanks for upholding Discord&apos;s Terms of Service and Community Guidelines.
                      </span>
                    </span>
                    <ChevronRight className="h-5 w-5 text-dc-muted" />
                  </button>
                </section>
              </div>
            ) : active === "appearance" ? (
              <section className="mx-auto max-w-[740px] space-y-3">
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
              <div className="mx-auto max-w-[740px]">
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
            ) : active === "nitro" || active === "server-boost" || active === "billing" ? (
              <div className="mx-auto max-w-[740px] space-y-4">
                <h2 className="text-[20px] font-bold text-dc-header capitalize">
                  {active.replace(/-/g, " ")}
                </h2>
                <p className="text-[14px] text-dc-muted">
                  Explore Nitro perks and Server Boosting on the Nitro page.
                </p>
                <Link
                  href="/channels/nitro"
                  className="inline-flex h-9 items-center rounded-[3px] bg-dc-blurple px-4 text-[14px] font-medium text-white hover:bg-dc-blurple-hover"
                >
                  Open Nitro
                </Link>
              </div>
            ) : (
              <div className="mx-auto max-w-[740px] space-y-4">
                <h2 className="text-[20px] font-bold text-dc-header capitalize">
                  {active.replace(/-/g, " ")}
                </h2>
                <p className="text-[14px] text-dc-muted">
                  {active === "privacy"
                    ? "Control who can DM you, add you as a friend, and see your activity."
                    : active === "notifications"
                      ? "Choose desktop and mobile notification preferences for mentions and messages."
                      : "Microphone, camera, and output device preferences for voice and video."}
                </p>
                <div className="rounded-[8px] bg-[#2b2d31] p-4 text-[14px] text-dc-muted">
                  Fine-grained controls for this section are coming soon. Core chat, voice, and
                  presence already work from the main app.
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={closeSettings}
            className="absolute top-6 right-6 flex flex-col items-center gap-1 text-dc-muted hover:text-dc-header"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-dc-muted">
              <X className="h-5 w-5" />
            </span>
            <span className="text-[13px] font-semibold">ESC</span>
          </button>
        </main>
      </div>
    </div>
  );
}
