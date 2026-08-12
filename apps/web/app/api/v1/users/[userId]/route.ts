import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { toProfileDto } from "@/features/users/serialize";
import { otherUserId } from "@/features/friends/serialize";
import { serverIconPublicUrl } from "@/features/uploads/urls";
import type { FriendshipRow, ProfileRow } from "@/types/database";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

type Params = { params: Promise<{ userId: string }> };

export async function GET(_request: Request, { params }: Params) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { userId } = await params;
  const db = supabase as unknown as Db;

  if (!userId || userId === "me") {
    return jsonError("validation_error", "Invalid user id", 400);
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !profile) {
    return jsonError("not_found", "User not found", 404);
  }

  const row = profile as ProfileRow;

  const [{ data: connections }, { data: widgets }, { data: noteRow }, { data: friendship }] =
    await Promise.all([
      db
        .from("profile_connections")
        .select("*")
        .eq("user_id", userId)
        .eq("visibility", "everyone")
        .order("position", { ascending: true }),
      db
        .from("profile_widgets")
        .select("*")
        .eq("user_id", userId)
        .order("position", { ascending: true }),
      userId === user.id
        ? Promise.resolve({ data: null })
        : db
            .from("user_notes")
            .select("note")
            .eq("author_id", user.id)
            .eq("target_id", userId)
            .maybeSingle(),
      db
        .from("friendships")
        .select("*")
        .or(
          `and(user_a.eq.${user.id},user_b.eq.${userId}),and(user_a.eq.${userId},user_b.eq.${user.id})`,
        )
        .maybeSingle(),
    ]);

  const friendshipRow = friendship as FriendshipRow | null;
  const isFriend = friendshipRow?.status === "accepted";
  const friendsSince = isFriend ? friendshipRow!.updated_at || friendshipRow!.created_at : null;

  // Mutual servers
  const { data: myMemberships } = await supabase
    .from("server_members")
    .select("server_id")
    .eq("user_id", user.id);
  const myServerIds = (myMemberships ?? []).map((m) => m.server_id);

  let mutualServers: {
    id: string;
    name: string;
    icon_url: string | null;
  }[] = [];

  if (myServerIds.length) {
    const { data: theirMemberships } = await supabase
      .from("server_members")
      .select("server_id")
      .eq("user_id", userId)
      .in("server_id", myServerIds);
    const mutualIds = (theirMemberships ?? []).map((m) => m.server_id);
    if (mutualIds.length) {
      const { data: servers } = await supabase
        .from("servers")
        .select("id, name, icon_path")
        .in("id", mutualIds)
        .is("deleted_at", null);
      mutualServers = (servers ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        icon_url: serverIconPublicUrl(s.icon_path),
      }));
    }
  }

  // Mutual friends (accepted friendships of both)
  const { data: myFriends } = await supabase
    .from("friendships")
    .select("*")
    .eq("status", "accepted")
    .or(`user_a.eq.${user.id},user_b.eq.${user.id}`);

  const myFriendIds = new Set(
    ((myFriends ?? []) as FriendshipRow[]).map((f) => otherUserId(f, user.id)),
  );

  const { data: theirFriends } = await supabase
    .from("friendships")
    .select("*")
    .eq("status", "accepted")
    .or(`user_a.eq.${userId},user_b.eq.${userId}`);

  const mutualFriendIds = ((theirFriends ?? []) as FriendshipRow[])
    .map((f) => otherUserId(f, userId))
    .filter((id) => myFriendIds.has(id) && id !== user.id && id !== userId);

  let mutualFriends: ReturnType<typeof toProfileDto>[] = [];
  if (mutualFriendIds.length) {
    const { data: friendProfiles } = await supabase
      .from("profiles")
      .select("*")
      .in("id", mutualFriendIds.slice(0, 50));
    mutualFriends = (friendProfiles ?? []).map((p) => toProfileDto(p as ProfileRow));
  }

  return jsonOk({
    profile: toProfileDto(row),
    connections: (connections ?? []).map(
      (c: {
        id: string;
        provider: string;
        username: string;
        url: string | null;
        verified: boolean;
      }) => ({
        id: c.id,
        provider: c.provider,
        username: c.username,
        url: c.url,
        verified: c.verified,
      }),
    ),
    widgets: widgets ?? [],
    note: (noteRow as { note?: string } | null)?.note ?? null,
    friendship: {
      status: friendshipRow?.status ?? null,
      friends_since: friendsSince,
      is_friend: isFriend,
    },
    mutual_servers: mutualServers,
    mutual_friends: mutualFriends,
  });
}
