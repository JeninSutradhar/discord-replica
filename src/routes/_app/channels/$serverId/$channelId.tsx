import { createFileRoute } from "@tanstack/react-router";
import { ChannelView } from "@/components/discord/ChannelView";

export const Route = createFileRoute("/_app/channels/$serverId/$channelId")({
  head: ({ params }) => ({
    meta: [
      {
        title:
          params.serverId === "@me"
            ? "Discord | Friends"
            : `#${params.channelId} | Discord`,
      },
    ],
  }),
  component: ChannelRoute,
});

function ChannelRoute() {
  const { serverId, channelId } = Route.useParams();
  return <ChannelView serverId={serverId} channelId={channelId} />;
}
