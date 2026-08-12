"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Link2, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProfileDto } from "@/features/users/serialize";
import { useDiscordApp } from "@/lib/discord-app-context";
import { resolveAvatarUrl } from "@/features/uploads/avatar";
import {
  AVATAR_DECORATIONS,
  CONNECTION_PROVIDERS,
  DISPLAY_NAME_FONTS,
  NAMEPLATES,
  PROFILE_EFFECTS,
  PROFILE_FRAMES,
} from "@/features/users/cosmetics";

type Widget = { id: string; title: string; type: string };
type Connection = {
  id: string;
  provider: string;
  username: string;
  url: string | null;
};

const PLACEHOLDER_WIDGETS = [
  "Favorite game",
  "Games I like",
  "Games in rotation",
  "Want to play",
];

export function EditProfileView({
  profile,
  onCloseEdit,
}: {
  profile: ProfileDto;
  onCloseEdit?: () => void;
}) {
  const { updateMe, customStatus, myStatus } = useDiscordApp();
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [pronouns, setPronouns] = useState(profile.pronouns ?? "");
  const [bannerColor, setBannerColor] = useState(
    profile.banner_color ?? profile.accent_color ?? "#000000",
  );
  const [accentColor, setAccentColor] = useState(profile.accent_color ?? "#5865f2");
  const [nameplate, setNameplate] = useState(profile.nameplate ?? "none");
  const [avatarDecoration, setAvatarDecoration] = useState(profile.avatar_decoration ?? "none");
  const [profileEffect, setProfileEffect] = useState(profile.profile_effect ?? "none");
  const [profileFrame, setProfileFrame] = useState(profile.profile_frame ?? "none");
  const [displayFont, setDisplayFont] = useState(profile.display_name_font ?? "default");
  const [avatarPreview, setAvatarPreview] = useState(profile.avatar_url);
  const [bannerPreview, setBannerPreview] = useState(profile.banner_url);
  const [tab, setTab] = useState<"board" | "activity" | "wishlist">("board");
  const [widgets, setWidgets] = useState<Widget[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [connProvider, setConnProvider] = useState<string>(CONNECTION_PROVIDERS[0]!.id);
  const [connUsername, setConnUsername] = useState("");
  const [connUrl, setConnUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void fetch("/api/v1/users/me/widgets")
      .then((r) => r.json())
      .then((j) => setWidgets(j.data ?? []))
      .catch(() => undefined);
    void fetch("/api/v1/users/me/connections")
      .then((r) => r.json())
      .then((j) => setConnections(j.data ?? []))
      .catch(() => undefined);
  }, []);

  const markDirty = () => setDirty(true);

  const fontStyle = useMemo(() => {
    return (
      DISPLAY_NAME_FONTS.find((f) => f.id === displayFont)?.style ?? DISPLAY_NAME_FONTS[0]!.style
    );
  }, [displayFont]);

  const decoration = AVATAR_DECORATIONS.find((d) => d.id === avatarDecoration);
  const effect = PROFILE_EFFECTS.find((e) => e.id === profileEffect);
  const frame = PROFILE_FRAMES.find((f) => f.id === profileFrame);
  const plate = NAMEPLATES.find((n) => n.id === nameplate);

  const nullify = (id: string) => (id === "none" ? null : id);

  const saveAll = async () => {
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
        banner_color: bannerColor,
        nameplate: nullify(nameplate),
        avatar_decoration: nullify(avatarDecoration),
        profile_effect: nullify(profileEffect),
        profile_frame: nullify(profileFrame),
        display_name_font:
          displayFont === "default" || displayFont === "none" ? null : displayFont,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to save profile");
      return;
    }
    setDirty(false);
    setMessage("Profile saved");
    updateMe({
      name: displayName,
      bio: bio || undefined,
      pronouns: pronouns || undefined,
      color: accentColor,
      ...(json.data?.banner_url ? { banner: json.data.banner_url } : {}),
      ...(json.data?.avatar_url
        ? { avatar: resolveAvatarUrl(json.data.avatar_url, profile.username) }
        : {}),
    });
  };

  const uploadAvatar = async (file: File) => {
    setSaving(true);
    setError(null);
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
      const next = json.data?.avatar_url ?? avatarPreview;
      setAvatarPreview(next);
      if (next) updateMe({ avatar: resolveAvatarUrl(next, profile.username) });
      setMessage("Avatar updated");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Avatar upload failed");
    } finally {
      setSaving(false);
    }
  };

  const uploadBanner = async (file: File) => {
    setSaving(true);
    setError(null);
    try {
      const { uploadFile } = await import("@/features/uploads/clientUpload");
      const mediaId = await uploadFile({ file, purpose: "banner" });
      const res = await fetch("/api/v1/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ banner_media_id: mediaId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Failed to set banner");
      const next = json.data?.banner_url ?? bannerPreview;
      setBannerPreview(next);
      if (next) updateMe({ banner: next });
      setMessage("Banner updated");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Banner upload failed");
    } finally {
      setSaving(false);
    }
  };

  const addWidget = async (title: string) => {
    const res = await fetch("/api/v1/users/me/widgets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "custom", title, payload: {} }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) setWidgets((w) => [...w, json.data]);
  };

  const deleteWidget = async (id: string) => {
    const res = await fetch(`/api/v1/users/me/widgets/${id}`, { method: "DELETE" });
    if (res.ok || res.status === 204) setWidgets((w) => w.filter((x) => x.id !== id));
  };

  const addConnection = async () => {
    if (!connUsername.trim()) return;
    setSaving(true);
    setError(null);
    const res = await fetch("/api/v1/users/me/connections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: connProvider,
        username: connUsername.trim(),
        url: connUrl.trim() || null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to add connection");
      return;
    }
    setConnections((c) => {
      const rest = c.filter((x) => x.provider !== json.data.provider);
      return [...rest, json.data];
    });
    setConnUsername("");
    setConnUrl("");
    setMessage("Connection saved");
  };

  const removeConnection = async (id: string) => {
    const res = await fetch(`/api/v1/users/me/connections/${id}`, { method: "DELETE" });
    if (res.ok) setConnections((c) => c.filter((x) => x.id !== id));
  };

  const memberSince = new Date(profile.created_at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="relative flex h-full min-h-0 flex-1 gap-4 overflow-hidden">
      {/* Left edit column */}
      <div className="dc-scroll w-[280px] shrink-0 overflow-y-auto pr-2">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[20px] font-bold text-dc-header">Main Profile</h2>
          {onCloseEdit ? (
            <button
              type="button"
              onClick={onCloseEdit}
              className="text-[12px] text-dc-muted hover:text-dc-header"
            >
              Back to Account
            </button>
          ) : null}
        </div>

        {error ? <p className="mb-2 text-[13px] text-dc-red">{error}</p> : null}
        {message ? <p className="mb-2 text-[13px] text-dc-green">{message}</p> : null}

        <div className="mb-4">
          <p className="mb-1.5 text-[12px] font-bold tracking-wide text-dc-muted uppercase">
            Nameplate
          </p>
          <div
            className="flex h-10 items-center gap-2 rounded-full px-2"
            style={{ background: plate?.id === "none" ? "#1e1f22" : plate?.gradient }}
          >
            <div className="h-7 w-7 overflow-hidden rounded-full bg-dc-blurple">
              {avatarPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
              ) : null}
            </div>
            <select
              value={nameplate}
              onChange={(e) => {
                setNameplate(e.target.value);
                markDirty();
              }}
              className="h-8 flex-1 rounded-full bg-black/30 px-2 text-[13px] text-white outline-none"
            >
              {NAMEPLATES.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2">
          <div>
            <p className="mb-1.5 text-[12px] font-bold tracking-wide text-dc-muted uppercase">
              Avatar
            </p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="relative flex h-[88px] w-full items-center justify-center overflow-hidden rounded-[8px] bg-[#1e1f22]"
              style={{
                boxShadow:
                  decoration && decoration.id !== "none"
                    ? `0 0 0 3px transparent, 0 0 0 5px`
                    : undefined,
                backgroundImage:
                  decoration && decoration.id !== "none" ? decoration.ring : undefined,
                padding: decoration && decoration.id !== "none" ? 4 : 0,
              }}
            >
              <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-[6px] bg-[#2b2d31]">
                {avatarPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Plus className="h-6 w-6 text-dc-muted" />
                )}
              </span>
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
          </div>
          <div>
            <p className="mb-1.5 text-[12px] font-bold tracking-wide text-dc-muted uppercase">
              Avatar Decoration
            </p>
            <select
              value={avatarDecoration}
              onChange={(e) => {
                setAvatarDecoration(e.target.value);
                markDirty();
              }}
              className="h-[88px] w-full rounded-[8px] bg-[#1e1f22] px-2 text-[13px] outline-none"
            >
              {AVATAR_DECORATIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-4">
          <p className="mb-1.5 text-[12px] font-bold tracking-wide text-dc-muted uppercase">
            Banner Color
          </p>
          <button
            type="button"
            onClick={() => bannerRef.current?.click()}
            className="relative mb-2 h-12 w-full overflow-hidden rounded-[8px]"
            style={{
              backgroundColor: bannerColor,
              backgroundImage: bannerPreview ? `url(${bannerPreview})` : undefined,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
            title="Upload banner image"
          />
          <input
            ref={bannerRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void uploadBanner(f);
              e.target.value = "";
            }}
          />
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={bannerColor}
              onChange={(e) => {
                setBannerColor(e.target.value);
                markDirty();
              }}
              className="h-9 w-14 cursor-pointer rounded bg-transparent"
            />
            <input
              type="color"
              value={accentColor}
              onChange={(e) => {
                setAccentColor(e.target.value);
                markDirty();
              }}
              className="h-9 w-14 cursor-pointer rounded bg-transparent"
              title="Accent color"
            />
            <button
              type="button"
              onClick={() => {
                setBannerPreview(null);
                void fetch("/api/v1/users/me", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ banner_media_id: null }),
                }).then(() => updateMe({ banner: undefined }));
              }}
              className="h-9 rounded-[3px] bg-[#4e5058] px-3 text-[12px] text-white hover:bg-[#6d6f78]"
            >
              Remove image
            </button>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2">
          <div>
            <p className="mb-1.5 text-[12px] font-bold tracking-wide text-dc-muted uppercase">
              Profile Effect
            </p>
            <select
              value={profileEffect}
              onChange={(e) => {
                setProfileEffect(e.target.value);
                markDirty();
              }}
              className="h-14 w-full rounded-[8px] bg-[#1e1f22] px-2 text-[13px] outline-none"
            >
              {PROFILE_EFFECTS.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <p className="mb-1.5 text-[12px] font-bold tracking-wide text-dc-muted uppercase">
              Profile Frame
            </p>
            <select
              value={profileFrame}
              onChange={(e) => {
                setProfileFrame(e.target.value);
                markDirty();
              }}
              className="h-14 w-full rounded-[8px] bg-[#1e1f22] px-2 text-[13px] outline-none"
            >
              {PROFILE_FRAMES.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-4">
          <p className="mb-1.5 text-[12px] font-bold tracking-wide text-dc-muted uppercase">
            Display Name Style
          </p>
          <div className="flex flex-wrap gap-2">
            {DISPLAY_NAME_FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setDisplayFont(f.id);
                  markDirty();
                }}
                className={cn(
                  "rounded-[8px] bg-[#1e1f22] px-3 py-2 text-[14px] text-dc-header",
                  displayFont === f.id && "ring-2 ring-dc-blurple",
                )}
                style={f.style}
              >
                {displayName.slice(0, 8) || f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4 space-y-2">
          <label className="block text-[12px] font-bold text-dc-muted uppercase">Display Name</label>
          <input
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              markDirty();
            }}
            maxLength={32}
            className="h-10 w-full rounded-[4px] bg-dc-input px-3 outline-none"
          />
          <label className="block text-[12px] font-bold text-dc-muted uppercase">Pronouns</label>
          <input
            value={pronouns}
            onChange={(e) => {
              setPronouns(e.target.value);
              markDirty();
            }}
            maxLength={40}
            placeholder="Add pronouns"
            className="h-10 w-full rounded-[4px] bg-dc-input px-3 outline-none"
          />
          <label className="block text-[12px] font-bold text-dc-muted uppercase">Bio</label>
          <textarea
            value={bio}
            onChange={(e) => {
              setBio(e.target.value);
              markDirty();
            }}
            maxLength={190}
            rows={3}
            placeholder="Your vibe in five words"
            className="w-full rounded-[4px] bg-dc-input px-3 py-2 outline-none"
          />
        </div>

        <div className="mb-4 rounded-[8px] border border-[#5865f2]/50 bg-gradient-to-r from-[#5865f2]/20 to-[#eb459e]/20 p-3">
          <p className="text-[13px] font-semibold text-dc-header">Get Nitro</p>
          <p className="mt-0.5 text-[12px] text-dc-muted">
            Unlock more profile effects, decorations, and animated banners.
          </p>
          <Link
            href="/channels/nitro"
            className="mt-2 inline-flex h-8 items-center rounded-[3px] bg-white px-3 text-[13px] font-semibold text-[#5865f2]"
          >
            Get Nitro
          </Link>
        </div>

        <div className="mb-6 space-y-2">
          <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
            Connections
          </p>
          {connections.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-2 rounded-[8px] bg-[#1e1f22] px-3 py-2"
            >
              <Link2 className="h-4 w-4 text-dc-muted" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-dc-header capitalize">
                  {c.provider}
                </p>
                <p className="truncate text-[12px] text-dc-muted">{c.username}</p>
              </div>
              <button
                type="button"
                onClick={() => void removeConnection(c.id)}
                className="text-dc-muted hover:text-dc-red"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
          <select
            value={connProvider}
            onChange={(e) => setConnProvider(e.target.value)}
            className="h-9 w-full rounded-[4px] bg-dc-input px-2 text-[13px] outline-none"
          >
            {CONNECTION_PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <input
            value={connUsername}
            onChange={(e) => setConnUsername(e.target.value)}
            placeholder={
              CONNECTION_PROVIDERS.find((p) => p.id === connProvider)?.placeholder ?? "Username"
            }
            className="h-9 w-full rounded-[4px] bg-dc-input px-3 text-[13px] outline-none"
          />
          <input
            value={connUrl}
            onChange={(e) => setConnUrl(e.target.value)}
            placeholder="Profile URL (optional)"
            className="h-9 w-full rounded-[4px] bg-dc-input px-3 text-[13px] outline-none"
          />
          <button
            type="button"
            disabled={saving || !connUsername.trim()}
            onClick={() => void addConnection()}
            className="h-8 w-full rounded-[3px] bg-[#4e5058] text-[13px] font-medium text-white hover:bg-[#6d6f78] disabled:opacity-50"
          >
            + Add Connection
          </button>
        </div>
      </div>

      {/* Live preview card */}
      <div className="dc-scroll min-w-0 flex-1 overflow-y-auto px-2">
        <div
          className="mx-auto max-w-[340px] overflow-hidden rounded-[12px] bg-[#111214]"
          style={{
            border: frame && frame.id !== "none" ? frame.border : undefined,
          }}
        >
          <div
            className="relative h-[120px] bg-cover bg-center"
            style={{
              backgroundColor: bannerColor,
              backgroundImage: bannerPreview ? `url(${bannerPreview})` : undefined,
            }}
          >
            {effect && effect.id !== "none" ? (
              <div className="pointer-events-none absolute inset-0" style={{ background: effect.css }} />
            ) : null}
          </div>
          <div className="relative px-4 pb-4">
            <div className="-mt-12 flex items-end gap-2">
              <div
                className="rounded-full p-[3px]"
                style={{
                  background:
                    decoration && decoration.id !== "none" ? decoration.ring : "transparent",
                }}
              >
                <div className="h-20 w-20 overflow-hidden rounded-full border-[6px] border-[#111214] bg-dc-blurple">
                  {avatarPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-[28px] font-bold text-white">
                      {displayName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </div>
              </div>
              {customStatus ? (
                <div className="mb-2 max-w-[160px] rounded-[12px] bg-[#2b2d31] px-2.5 py-1.5 text-[12px] text-dc-normal">
                  {customStatus}
                </div>
              ) : null}
            </div>
            <h2 className="mt-3 text-[24px] leading-7 text-dc-header" style={fontStyle}>
              {displayName}
            </h2>
            <p className="mt-1 text-[14px] text-dc-muted">
              {profile.username}
              {pronouns ? ` · ${pronouns}` : " · Add pronouns"}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="h-8 flex-1 rounded-[3px] bg-dc-blurple text-[14px] font-medium text-white"
              >
                Message
              </button>
              <button
                type="button"
                className="flex h-8 w-8 items-center justify-center rounded-[3px] bg-[#4e5058] text-white"
              >
                ···
              </button>
            </div>
            <div className="mt-4 space-y-3 text-[14px]">
              <div>
                <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">About Me</p>
                <p className="mt-1 text-dc-normal">{bio || "Your vibe in five words"}</p>
              </div>
              <div>
                <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                  Member Since
                </p>
                <p className="mt-1 text-dc-normal">{memberSince}</p>
              </div>
              <div>
                <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                  Connections
                </p>
                <div className="mt-1 space-y-1">
                  {connections.length === 0 ? (
                    <p className="text-dc-muted">No connections yet</p>
                  ) : (
                    connections.map((c) => (
                      <div key={c.id} className="flex items-center gap-2 text-dc-normal">
                        <Link2 className="h-3.5 w-3.5 text-dc-muted" />
                        <span className="capitalize">{c.provider}</span>
                        <span className="text-dc-muted">{c.username}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div>
                <p className="text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                  Note (only visible to you)
                </p>
                <p className="mt-1 text-dc-muted">Click to add a note</p>
              </div>
            </div>
            {plate && plate.id !== "none" ? (
              <div
                className="mt-3 h-6 rounded-full"
                style={{ background: plate.gradient }}
                title="Nameplate"
              />
            ) : null}
            <p className="mt-2 text-[11px] text-dc-muted capitalize">Status: {myStatus}</p>
          </div>
        </div>
      </div>

      {/* Widgets column */}
      <div className="dc-scroll w-[320px] shrink-0 overflow-y-auto pl-2">
        <div className="mb-3 flex gap-4 border-b border-dc-divider">
          {(
            [
              ["board", "Board"],
              ["activity", "Activity"],
              ["wishlist", "Wishlist"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "pb-2 text-[14px] font-semibold",
                tab === id
                  ? "border-b-2 border-white text-dc-header"
                  : "text-dc-muted hover:text-dc-header",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "board" ? (
          <>
            <h3 className="text-[16px] font-bold text-dc-header">
              Customize your profile with Widgets
            </h3>
            <p className="mt-1 mb-4 text-[13px] text-dc-muted">
              Choose from our library of Widgets to share more about yourself and your interests.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {widgets.map((w) => (
                <div
                  key={w.id}
                  className="group relative flex h-24 flex-col justify-end overflow-hidden rounded-[8px] bg-[#1e1f22] p-2"
                >
                  <p className="text-[13px] font-semibold text-dc-header">{w.title}</p>
                  <button
                    type="button"
                    onClick={() => void deleteWidget(w.id)}
                    className="absolute top-1 right-1 hidden rounded bg-black/50 p-0.5 group-hover:block"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {PLACEHOLDER_WIDGETS.map((title) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => void addWidget(title)}
                  className="flex h-24 flex-col items-start justify-end rounded-[8px] bg-[#1e1f22]/80 p-2 text-left hover:bg-[#2b2d31]"
                >
                  <Plus className="mb-auto h-5 w-5 text-dc-muted" />
                  <p className="text-[13px] font-semibold text-dc-header">{title}</p>
                </button>
              ))}
            </div>
          </>
        ) : tab === "activity" ? (
          <div className="rounded-[8px] bg-[#1e1f22] p-4 text-[14px] text-dc-muted">
            Your recent activity across servers and games will show here once you start chatting and
            joining voice.
          </div>
        ) : (
          <div className="rounded-[8px] bg-[#1e1f22] p-4 text-[14px] text-dc-muted">
            Wishlist items can be added as widgets from the Board tab.
          </div>
        )}
      </div>

      {/* Sticky save bar */}
      {dirty ? (
        <div className="pointer-events-none absolute right-24 bottom-6 left-[240px] z-10 flex justify-center">
          <div className="pointer-events-auto flex items-center gap-3 rounded-[8px] bg-[#111214] px-4 py-3 shadow-xl">
            <span className="text-[14px] text-dc-header">Careful — you have unsaved changes!</span>
            <button
              type="button"
              onClick={() => {
                setDisplayName(profile.display_name);
                setBio(profile.bio ?? "");
                setPronouns(profile.pronouns ?? "");
                setBannerColor(profile.banner_color ?? profile.accent_color ?? "#000000");
                setAccentColor(profile.accent_color ?? "#5865f2");
                setNameplate(profile.nameplate ?? "none");
                setAvatarDecoration(profile.avatar_decoration ?? "none");
                setProfileEffect(profile.profile_effect ?? "none");
                setProfileFrame(profile.profile_frame ?? "none");
                setDisplayFont(profile.display_name_font ?? "default");
                setDirty(false);
              }}
              className="text-[14px] text-dc-muted hover:underline"
            >
              Reset
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveAll()}
              className="h-8 rounded-[3px] bg-dc-green px-4 text-[14px] font-medium text-white disabled:opacity-60"
            >
              Save Changes
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
