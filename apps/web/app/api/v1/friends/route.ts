import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { toProfileDto } from "@/features/users/serialize";
import type { FriendshipRow, ProfileRow } from "@/types/database";
import { otherUserId } from "@/features/friends/serialize";

export async function GET(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;

  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? "all";

  if (status === "blocked") {
    const { data: blocks, error } = await supabase
      .from("user_blocks")
      .select("blocked_id, created_at")
      .eq("blocker_id", user.id);
    if (error) return jsonError("list_failed", error.message, 400);
    const ids = (blocks ?? []).map((b) => b.blocked_id);
    if (!ids.length) return jsonOk([]);
    const { data: profiles } = await supabase.from("profiles").select("*").in("id", ids);
    const byId = new Map((profiles ?? []).map((p) => [p.id, p as ProfileRow]));
    return jsonOk(
      (blocks ?? []).map((b) => ({
        user: toProfileDto(byId.get(b.blocked_id)!),
        activity: null,
        since: b.created_at,
        status: "blocked" as const,
      })),
    );
  }

  const { data: rows, error } = await supabase
    .from("friendships")
    .select("*")
    .or(`user_a.eq.${user.id},user_b.eq.${user.id}`);

  if (error) return jsonError("list_failed", error.message, 400);

  let friendships = (rows ?? []) as FriendshipRow[];
  if (status === "pending") {
    friendships = friendships.filter((f) => f.status === "pending");
  } else if (status === "all" || status === "online") {
    friendships = friendships.filter((f) => f.status === "accepted");
  }

  const otherIds = friendships.map((f) => otherUserId(f, user.id));
  if (!otherIds.length) return jsonOk([]);

  const { data: profiles } = await supabase.from("profiles").select("*").in("id", otherIds);
  const byId = new Map((profiles ?? []).map((p) => [p.id, p as ProfileRow]));

  const { data: presence } = await supabase
    .from("presence_snapshots")
    .select("user_id, status, custom_status, activities, last_seen_at")
    .in("user_id", otherIds);
  const presenceById = new Map((presence ?? []).map((p) => [p.user_id, p]));

  let items = friendships.map((f) => {
    const oid = otherUserId(f, user.id);
    const profile = byId.get(oid)!;
    const snap = presenceById.get(oid);
    const activity =
      snap?.custom_status ??
      profile.custom_status ??
      (Array.isArray(snap?.activities) && snap.activities[0]
        ? String((snap.activities[0] as { name?: string }).name ?? "")
        : null);
    return {
      friendship_id: f.id,
      user: toProfileDto(profile),
      activity: activity || null,
      since: f.created_at,
      status: f.status === "pending" ? ("pending" as const) : ("all" as const),
      direction:
        f.status === "pending"
          ? f.requested_by === user.id
            ? ("outgoing" as const)
            : ("incoming" as const)
          : undefined,
      presence_status: snap?.status ?? profile.status,
    };
  });

  if (status === "online") {
    items = items.filter((i) => {
      const s = i.presence_status;
      return s === "online" || s === "idle" || s === "dnd";
    });
  }

  return jsonOk(items);
}
