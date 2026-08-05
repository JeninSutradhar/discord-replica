"use client";

import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";

export default function InviteRedeemPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const router = useRouter();
  const [preview, setPreview] = useState<{
    server?: { name: string; approximate_member_count?: number };
    expired?: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await fetch(`/api/v1/invites/${encodeURIComponent(code)}`);
      const json = await res.json().catch(() => ({}));
      if (cancelled) return;
      if (!res.ok) {
        setError(json.error?.message ?? "Invite not found");
        return;
      }
      setPreview(json.data);
    })();
    return () => {
      cancelled = true;
    };
  }, [code]);

  const redeem = async () => {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/v1/invites/${encodeURIComponent(code)}/redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    const json = await res.json().catch(() => ({}));
    setLoading(false);
    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent(`/invite/${code}`)}`);
      return;
    }
    if (!res.ok) {
      setError(json.error?.message ?? "Could not redeem invite");
      return;
    }
    const { server_id, channel_id } = json.data;
    if (channel_id) router.push(`/channels/${server_id}/${channel_id}`);
    else router.push(`/channels/${server_id}`);
    router.refresh();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#1a1a2e] via-[#404eed] to-[#6a35d1] p-4">
      <div className="w-full max-w-md rounded-[8px] bg-dc-chat p-8 text-center shadow-2xl">
        <h1 className="text-[24px] font-bold text-dc-header">Server Invite</h1>
        {error ? <p className="mt-3 text-dc-red">{error}</p> : null}
        {preview?.expired ? (
          <p className="mt-3 text-dc-muted">This invite has expired.</p>
        ) : preview?.server ? (
          <>
            <p className="mt-4 text-[18px] text-dc-header">{preview.server.name}</p>
            <p className="mt-1 text-[14px] text-dc-muted">
              {preview.server.approximate_member_count ?? "?"} members
            </p>
            <button
              type="button"
              onClick={redeem}
              disabled={loading}
              className="mt-6 h-11 w-full rounded-[3px] bg-dc-blurple text-[16px] font-medium text-white hover:bg-dc-blurple-hover disabled:opacity-60"
            >
              {loading ? "Joining…" : "Accept Invite"}
            </button>
          </>
        ) : !error ? (
          <p className="mt-4 text-dc-muted">Loading invite…</p>
        ) : null}
      </div>
    </div>
  );
}
