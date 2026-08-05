import { FriendsView } from "@/components/discord/ChannelView";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

type Props = { params: Promise<{ serverId: string }> };

function isMeHome(serverId: string) {
  const id = decodeURIComponent(serverId);
  return id === "@me" || id === "me";
}

export default async function ServerOrMePage({ params }: Props) {
  const { serverId: raw } = await params;
  const serverId = decodeURIComponent(raw);

  if (isMeHome(serverId)) {
    return <FriendsView />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: channels } = await supabase
    .from("channels")
    .select("id, type")
    .eq("server_id", serverId)
    .is("deleted_at", null)
    .order("position", { ascending: true });

  const general =
    channels?.find((c) => c.type === "guild_text") ?? channels?.[0] ?? null;

  if (general) {
    redirect(`/channels/${serverId}/${general.id}`);
  }

  return (
    <div className="flex flex-1 items-center justify-center p-8 text-dc-muted">
      This server has no channels yet.
    </div>
  );
}
