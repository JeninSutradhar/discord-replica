import { cn } from "@/lib/utils";
import type { Status, Channel } from "@/lib/discord-data";
import { Hash, Megaphone, Volume2, MessagesSquare } from "lucide-react";

export const statusColor: Record<Status, string> = {
  online: "#23a55a",
  idle: "#f0b232",
  dnd: "#f23f43",
  offline: "#80848e",
};

export function StatusDot({
  status,
  size = 10,
  ring = "var(--dc-sidebar)",
  className,
}: {
  status: Status;
  size?: number;
  ring?: string;
  className?: string;
}) {
  const border = Math.max(2, Math.round(size / 3.3));
  return (
    <span
      className={cn("block rounded-full", className)}
      style={{
        width: size + border * 2,
        height: size + border * 2,
        backgroundColor: ring,
        padding: border,
      }}
    >
      <span
        className="block h-full w-full rounded-full"
        style={{
          backgroundColor: statusColor[status],
          maskImage:
            status === "idle"
              ? "radial-gradient(circle at 25% 25%, transparent 42%, black 43%)"
              : status === "dnd"
                ? "linear-gradient(black, black)"
                : status === "offline"
                  ? "radial-gradient(circle, transparent 42%, black 43%)"
                  : undefined,
        }}
      >
        {status === "dnd" && (
          <span
            className="block rounded-full bg-dc-sidebar"
            style={{
              backgroundColor: ring,
              width: "56%",
              height: "22%",
              margin: "39% auto",
            }}
          />
        )}
      </span>
    </span>
  );
}

export function Avatar({
  src,
  alt,
  size = 32,
  status,
  ring = "var(--dc-sidebar)",
  className,
}: {
  src: string;
  alt: string;
  size?: number;
  status?: Status;
  ring?: string;
  className?: string;
}) {
  const initial = (alt?.trim()?.[0] ?? "?").toUpperCase();
  return (
    <span
      className={cn("relative inline-block shrink-0", className)}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="h-full w-full rounded-full object-cover"
          style={{ backgroundColor: "#232428" }}
        />
      ) : (
        <span
          className="flex h-full w-full items-center justify-center rounded-full text-[50%] font-semibold text-dc-header"
          style={{ backgroundColor: "#5865f2" }}
          aria-label={alt}
        >
          {initial}
        </span>
      )}
      {status && (
        <span className="absolute -right-0.5 -bottom-0.5">
          <StatusDot status={status} size={Math.round(size * 0.31)} ring={ring} />
        </span>
      )}
    </span>
  );
}

export function ChannelIcon({ kind, className }: { kind: Channel["kind"]; className?: string }) {
  const cls = cn("h-5 w-5 shrink-0 text-dc-faint", className);
  if (kind === "announcement") return <Megaphone className={cls} strokeWidth={2} />;
  if (kind === "voice") return <Volume2 className={cls} strokeWidth={2} />;
  if (kind === "forum") return <MessagesSquare className={cls} strokeWidth={2} />;
  return <Hash className={cls} strokeWidth={2} />;
}

export function Pill({ children, color }: { children: React.ReactNode; color?: string }) {
  return (
    <span
      className="inline-flex h-[15px] items-center gap-0.5 rounded-[3px] px-[3px] text-[10px] leading-none font-semibold text-white uppercase"
      style={{ backgroundColor: color ?? "var(--dc-blurple)" }}
    >
      {children}
    </span>
  );
}

export function UnreadBadge({ count }: { count: number }) {
  return (
    <span className="flex h-4 min-w-4 items-center justify-center rounded-lg bg-dc-red px-1 text-[12px] leading-none font-bold text-white">
      {count > 999 ? "999+" : count}
    </span>
  );
}

export function IconBtn({
  icon: Icon,
  label,
  onClick,
  active,
  className,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  onClick?: () => void;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "flex h-6 w-6 items-center justify-center transition-colors",
        active ? "text-dc-header" : "text-dc-muted hover:text-dc-normal",
        className,
      )}
    >
      <Icon className="h-6 w-6" strokeWidth={1.8} />
    </button>
  );
}
