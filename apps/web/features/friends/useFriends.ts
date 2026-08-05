"use client";

import { useCallback, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type FriendItem = {
  friendship_id?: string;
  user: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
    status: string;
    custom_status: string | null;
  };
  activity: string | null;
  since: string;
  status: "online" | "all" | "pending" | "blocked";
  direction?: "incoming" | "outgoing";
  presence_status?: string;
};

async function fetchFriends(status: string): Promise<FriendItem[]> {
  const res = await fetch(`/api/v1/friends?status=${status}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error?.message ?? "Failed to load friends");
  return json.data as FriendItem[];
}

export function useFriends() {
  const queryClient = useQueryClient();

  const online = useQuery({ queryKey: ["friends", "online"], queryFn: () => fetchFriends("online") });
  const all = useQuery({ queryKey: ["friends", "all"], queryFn: () => fetchFriends("all") });
  const pending = useQuery({
    queryKey: ["friends", "pending"],
    queryFn: () => fetchFriends("pending"),
  });
  const blocked = useQuery({
    queryKey: ["friends", "blocked"],
    queryFn: () => fetchFriends("blocked"),
  });

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["friends"] });
  }, [queryClient]);

  const request = useMutation({
    mutationFn: async (username: string) => {
      const res = await fetch("/api/v1/friends/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Request failed");
      return json.data;
    },
    onSuccess: invalidate,
  });

  const accept = useMutation({
    mutationFn: async (friendshipId: string) => {
      const res = await fetch(`/api/v1/friends/requests/${friendshipId}/accept`, {
        method: "POST",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Accept failed");
      return json.data;
    },
    onSuccess: invalidate,
  });

  const reject = useMutation({
    mutationFn: async (friendshipId: string) => {
      const res = await fetch(`/api/v1/friends/requests/${friendshipId}/reject`, {
        method: "POST",
      });
      if (!res.ok && res.status !== 204) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message ?? "Reject failed");
      }
    },
    onSuccess: invalidate,
  });

  const cancel = useMutation({
    mutationFn: async (friendshipId: string) => {
      const res = await fetch(`/api/v1/friends/requests/${friendshipId}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 204) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message ?? "Cancel failed");
      }
    },
    onSuccess: invalidate,
  });

  const unfriend = useMutation({
    mutationFn: async (userId: string) => {
      const res = await fetch(`/api/v1/friends/${userId}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message ?? "Unfriend failed");
      }
    },
    onSuccess: invalidate,
  });

  const block = useMutation({
    mutationFn: async (userId: string) => {
      const res = await fetch(`/api/v1/users/${userId}/block`, { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error?.message ?? "Block failed");
      return json.data;
    },
    onSuccess: invalidate,
  });

  const incoming = useMemo(
    () => (pending.data ?? []).filter((f) => f.direction === "incoming"),
    [pending.data],
  );
  const outgoing = useMemo(
    () => (pending.data ?? []).filter((f) => f.direction === "outgoing"),
    [pending.data],
  );

  return {
    online: online.data ?? [],
    all: all.data ?? [],
    incoming,
    outgoing,
    blocked: blocked.data ?? [],
    isLoading: online.isLoading || all.isLoading || pending.isLoading,
    request,
    accept,
    reject,
    cancel,
    unfriend,
    block,
    invalidate,
  };
}

export async function openOrCreateDm(recipientId: string): Promise<string> {
  const res = await fetch("/api/v1/users/me/dms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recipient_id: recipientId }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error?.message ?? "Failed to open DM");
  return (json.data as { id: string }).id;
}
