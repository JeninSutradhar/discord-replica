"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDiscordApp } from "@/lib/discord-app-context";

export function ServerDeletePanel({ serverId }: { serverId: string }) {
  const router = useRouter();
  const { refreshServers } = useDiscordApp();
  const [serverName, setServerName] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch(`/api/v1/servers/${serverId}`);
      const json = await res.json().catch(() => ({}));
      if (res.ok) setServerName(json.data?.name ?? "");
    })();
  }, [serverId]);

  const del = async () => {
    if (confirm !== serverName) {
      setError("Type the server name exactly to confirm.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/servers/${serverId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm_name: confirm }),
      });
      if (!res.ok && res.status !== 204) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message ?? "Delete failed");
      }
      await refreshServers();
      router.push("/channels/@me");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-[20px] font-bold text-dc-red">Delete Server</h2>
      <p className="text-[14px] text-dc-muted">
        Are you sure you want to delete <strong className="text-dc-header">{serverName}</strong>?
        This action cannot be undone. Type the server name to confirm.
      </p>
      {error ? <p className="text-[14px] text-dc-red">{error}</p> : null}
      <input
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder={serverName || "Server name"}
        className="h-10 w-full rounded-[4px] bg-dc-input px-3 text-dc-normal outline-none"
      />
      <button
        type="button"
        disabled={busy || confirm !== serverName}
        onClick={() => void del()}
        className="h-9 rounded-[3px] bg-dc-red px-4 text-[14px] font-medium text-white hover:brightness-110 disabled:opacity-50"
      >
        {busy ? "Deleting…" : "Delete Server"}
      </button>
    </div>
  );
}
