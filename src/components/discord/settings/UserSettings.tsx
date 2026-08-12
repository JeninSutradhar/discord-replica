import { Link, useNavigate } from "@tanstack/react-router";
import { clearSession } from "@/lib/session";
import { useDiscordApp } from "@/lib/discord-app-context";
import { getUser } from "@/lib/discord-data";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const sections = [
  {
    group: "User Settings",
    items: [
      { id: "account", label: "My Account" },
      { id: "profiles", label: "Profiles" },
      { id: "privacy", label: "Privacy & Safety" },
      { id: "apps", label: "Authorized Apps" },
      { id: "connections", label: "Connections" },
      { id: "devices", label: "Devices" },
    ],
  },
  {
    group: "Billing Settings",
    items: [
      { id: "nitro", label: "Nitro" },
      { id: "billing", label: "Server Boost" },
      { id: "subscriptions", label: "Subscriptions" },
    ],
  },
  {
    group: "App Settings",
    items: [
      { id: "appearance", label: "Appearance" },
      { id: "accessibility", label: "Accessibility" },
      { id: "voice", label: "Voice & Video" },
      { id: "text", label: "Text & Images" },
      { id: "notifications", label: "Notifications" },
      { id: "keybinds", label: "Keybinds" },
      { id: "language", label: "Language" },
      { id: "advanced", label: "Advanced" },
    ],
  },
  {
    group: "Activity Settings",
    items: [{ id: "activity", label: "Activity Privacy" }],
  },
  {
    group: "",
    items: [
      { id: "whats-new", label: "What's New" },
      { id: "logout", label: "Log Out" },
    ],
  },
];

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-10 rounded-full transition-colors",
        checked ? "bg-dc-green" : "bg-[#4e5058]",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform",
          checked ? "left-[18px]" : "left-0.5",
        )}
      />
    </button>
  );
}

function SectionBody({ section }: { section: string }) {
  const me = getUser("me");
  const { theme, setTheme, muted, setMuted } = useDiscordApp();
  const navigate = useNavigate();

  if (section === "logout") {
    clearSession();
    navigate({ to: "/login" });
    return null;
  }

  if (section === "account") {
    return (
      <div>
        <h2 className="text-[20px] font-bold text-dc-header">My Account</h2>
        <div className="mt-6 overflow-hidden rounded-[8px] bg-[#1e1f22]">
          <div className="h-24 bg-dc-blurple" />
          <div className="relative px-4 pb-4">
            <img
              src={me.avatar}
              alt=""
              className="-mt-10 h-20 w-20 rounded-full border-4 border-[#1e1f22]"
            />
            <div className="mt-2 flex items-center justify-between">
              <div>
                <p className="text-[20px] font-bold text-dc-header">{me.name}</p>
                <p className="text-dc-muted">vixietri</p>
              </div>
              <button type="button" className="h-8 rounded-[3px] bg-dc-blurple px-3 text-[14px] text-white">
                Edit User Profile
              </button>
            </div>
            <div className="mt-4 space-y-3 rounded-[8px] bg-[#2b2d31] p-4">
              {[
                ["Display Name", me.name],
                ["Username", "vixietri"],
                ["Email", "v******@gmail.com"],
                ["Phone Number", "******1234"],
              ].map(([l, v]) => (
                <div key={l} className="flex items-center justify-between">
                  <div>
                    <p className="text-[12px] font-bold text-dc-muted uppercase">{l}</p>
                    <p className="text-dc-header">{v}</p>
                  </div>
                  <button type="button" className="h-8 rounded-[3px] bg-[#4e5058] px-3 text-[14px] text-white">
                    Edit
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === "appearance") {
    return (
      <div>
        <h2 className="text-[20px] font-bold text-dc-header">Appearance</h2>
        <p className="mt-4 text-[12px] font-bold text-dc-muted uppercase">Theme</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {(["dark", "light", "ash", "onyx"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              className={cn(
                "h-16 w-24 rounded-[8px] border-2 capitalize",
                theme === t ? "border-dc-blurple" : "border-transparent",
                t === "light" ? "bg-[#fff] text-black" : "bg-[#1e1f22] text-white",
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <p className="mt-6 text-[12px] font-bold text-dc-muted uppercase">Message Display</p>
        <div className="mt-2 space-y-2">
          {["Cozy", "Compact"].map((m, i) => (
            <label key={m} className="flex items-center gap-3 rounded-[4px] bg-[#2b2d31] px-3 py-2">
              <input type="radio" name="msg" defaultChecked={i === 0} />
              <span>{m}</span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (section === "voice") {
    return (
      <div>
        <h2 className="text-[20px] font-bold text-dc-header">Voice & Video</h2>
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-dc-header">Input Device</p>
              <p className="text-[14px] text-dc-muted">Default Microphone</p>
            </div>
            <select className="h-9 rounded-[4px] bg-[#1e1f22] px-2 text-dc-normal">
              <option>Default</option>
              <option>Built-in Mic</option>
            </select>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-dc-header">Output Device</p>
              <p className="text-[14px] text-dc-muted">Default Speakers</p>
            </div>
            <select className="h-9 rounded-[4px] bg-[#1e1f22] px-2 text-dc-normal">
              <option>Default</option>
            </select>
          </div>
          <div className="flex items-center justify-between">
            <p className="font-semibold text-dc-header">Mute by default</p>
            <Toggle checked={muted} onChange={setMuted} />
          </div>
        </div>
      </div>
    );
  }

  if (section === "keybinds") {
    return (
      <div>
        <h2 className="text-[20px] font-bold text-dc-header">Keybinds</h2>
        <div className="mt-4 space-y-2">
          {[
            ["Open User Settings", "Ctrl/⌘ + ,"],
            ["Quick Switcher", "Ctrl/⌘ + K"],
            ["Toggle Pins", "Ctrl/⌘ + P"],
            ["Create or Join Server", "Ctrl/⌘ + Shift + N"],
          ].map(([a, k]) => (
            <div key={a} className="flex items-center justify-between rounded-[4px] bg-[#2b2d31] px-3 py-2">
              <span>{a}</span>
              <kbd className="rounded bg-[#1e1f22] px-2 py-1 text-[12px] text-dc-muted">{k}</kbd>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const titles: Record<string, string> = Object.fromEntries(
    sections.flatMap((g) => g.items.map((i) => [i.id, i.label])),
  );

  return (
    <div>
      <h2 className="text-[20px] font-bold text-dc-header">{titles[section] ?? section}</h2>
      <p className="mt-4 text-dc-muted">
        Mock settings for <strong className="text-dc-header">{titles[section]}</strong>. Toggles
        below are local-only for this prototype.
      </p>
      <div className="mt-6 space-y-3">
        {["Enable feature", "Show previews", "Sync across devices", "Developer mode"].map((label) => (
          <div key={label} className="flex items-center justify-between rounded-[4px] bg-[#2b2d31] px-3 py-3">
            <span className="text-dc-header">{label}</span>
            <Toggle checked={label !== "Show previews"} onChange={() => undefined} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function UserSettingsPage({ section }: { section: string }) {
  const navigate = useNavigate();

  return (
    <div className="fixed inset-0 z-[90] flex bg-[#313338] text-dc-normal">
      <aside className="dc-scroll flex w-[218px] shrink-0 flex-col items-end overflow-y-auto bg-[#2b2d31] py-15 pr-1.5 pl-5">
        <div className="w-[192px]">
          {sections.map((g) => (
            <div key={g.group || "misc"} className="mb-4">
              {g.group && (
                <p className="mb-1 px-2.5 text-[12px] font-bold tracking-wide text-dc-muted uppercase">
                  {g.group}
                </p>
              )}
              {g.items.map((item) =>
                item.id === "logout" ? (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      clearSession();
                      navigate({ to: "/login" });
                    }}
                    className="mb-0.5 w-full rounded-[4px] px-2.5 py-1.5 text-left text-[16px] text-dc-red hover:bg-dc-modifier-hover"
                  >
                    {item.label}
                  </button>
                ) : (
                  <Link
                    key={item.id}
                    to="/settings/$section"
                    params={{ section: item.id }}
                    className={cn(
                      "mb-0.5 block rounded-[4px] px-2.5 py-1.5 text-[16px]",
                      section === item.id
                        ? "bg-dc-modifier-selected text-dc-header"
                        : "text-dc-muted hover:bg-dc-modifier-hover hover:text-dc-header",
                    )}
                  >
                    {item.label}
                  </Link>
                ),
              )}
            </div>
          ))}
        </div>
      </aside>
      <main className="dc-scroll relative flex-1 overflow-y-auto px-10 py-15">
        <div className="mx-auto max-w-[740px]">
          <SectionBody section={section} />
        </div>
        <button
          type="button"
          onClick={() => navigate({ to: "/channels/$serverId", params: { serverId: "@me" } })}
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
