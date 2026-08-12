import { createFileRoute, redirect } from "@tanstack/react-router";
import { FriendsView } from "@/components/discord/ChannelView";
import { servers } from "@/lib/discord-data";

export const Route = createFileRoute("/_app/channels/$serverId/")({
  beforeLoad: ({ params }) => {
    if (params.serverId === "@me") return;
    if (["nitro", "shop", "quests"].includes(params.serverId)) return;
    const server = servers.find((s) => s.id === params.serverId);
    const channelId =
      server?.groups.flatMap((g) => g.channels).find((c) => c.kind !== "voice")?.id ?? "general";
    throw redirect({
      to: "/channels/$serverId/$channelId",
      params: { serverId: params.serverId, channelId },
    });
  },
  component: FriendsGate,
});

function FriendsGate() {
  const { serverId } = Route.useParams();
  if (serverId === "@me") return <FriendsView />;
  return null;
}
