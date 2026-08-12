import { cn } from "@/lib/utils";

export function LoadingSpinner({
  className,
  size = 32,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <div
      className={cn("dc-spinner", className)}
      style={{ width: size, height: size }}
      role="status"
      aria-label="Loading"
    />
  );
}

export function MessageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-6" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-[#3f4147]" />
          <div className="min-w-0 flex-1 space-y-2 pt-1">
            <div
              className="h-3.5 max-w-[140px] animate-pulse rounded bg-[#3f4147]"
              style={{ width: `${40 + (i % 3) * 20}%` }}
            />
            <div
              className="h-3.5 animate-pulse rounded bg-[#3f4147]"
              style={{ width: `${55 + (i % 4) * 10}%` }}
            />
            {i % 2 === 0 ? (
              <div className="h-3.5 w-[35%] animate-pulse rounded bg-[#3f4147]" />
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChannelSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="space-y-2 px-2 pt-4" aria-hidden>
      <div className="mb-3 h-3 w-24 animate-pulse rounded bg-[#3f4147]" />
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-8 animate-pulse rounded-[4px] bg-[#3f4147]/60"
          style={{ width: `${70 + (i % 3) * 10}%` }}
        />
      ))}
    </div>
  );
}

export function CenteredSpinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-dc-muted">
      <LoadingSpinner />
      {label ? <p className="text-[14px]">{label}</p> : null}
    </div>
  );
}
