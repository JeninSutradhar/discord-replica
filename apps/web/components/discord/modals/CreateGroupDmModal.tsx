"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";

type Friend = {
  user: { id: string; username: string; display_name: string };
};

export function CreateGroupDmModal({ onClose }: { onClose: () => void }) {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const qc = useQueryClient();

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/v1/friends?status=all");
      const json = await res.json().catch(() => ({}));
      if (res.ok) setFriends(json.data ?? []);
    })();
  }, []);

  const create = async () => {
    if (selected.length < 1) {
      setError("Select at least one friend");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/v1/users/me/group-dms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipient_ids: selected }),
    });
    const json = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to create group");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["dms"] });
    onClose();
    router.push(`/channels/@me/${json.data.id}`);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-[8px] bg-[#313338] p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[16px] font-semibold text-dc-header">New Group DM</h3>
          <button type="button" onClick={onClose}>
            <X className="h-5 w-5 text-dc-muted" />
          </button>
        </div>
        {error ? <p className="mb-2 text-[13px] text-dc-red">{error}</p> : null}
        <div className="dc-scroll mb-3 max-h-64 space-y-1 overflow-y-auto">
          {friends.map((f) => (
            <label key={f.user.id} className="flex items-center gap-2 rounded px-2 py-1.5 hover:bg-dc-modifier-hover">
              <input
                type="checkbox"
                checked={selected.includes(f.user.id)}
                onChange={(e) => {
                  setSelected((prev) =>
                    e.target.checked
                      ? [...prev, f.user.id]
                      : prev.filter((id) => id !== f.user.id),
                  );
                }}
              />
              <span className="text-[14px]">
                {f.user.display_name}{" "}
                <span className="text-dc-muted">@{f.user.username}</span>
              </span>
            </label>
          ))}
          {!friends.length ? (
            <p className="px-2 py-4 text-center text-[13px] text-dc-muted">No friends yet.</p>
          ) : null}
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void create()}
          className="h-9 w-full rounded bg-dc-blurple text-[14px] font-medium text-white disabled:opacity-60"
        >
          {loading ? "Creating…" : "Create Group DM"}
        </button>
      </div>
    </div>
  );
}
