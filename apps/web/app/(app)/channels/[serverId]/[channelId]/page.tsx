import { ChannelView } from "@/components/discord/ChannelView";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

type Props = {
  params: Promise<{ serverId: string; channelId: string }>;
};

export default async function ChannelPage({ params }: Props) {
  const { serverId, channelId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return <ChannelView serverId={decodeURIComponent(serverId)} channelId={channelId} />;
}
