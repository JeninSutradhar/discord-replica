import { createFileRoute } from "@tanstack/react-router";
import { QuestsView } from "@/components/discord/ChannelView";

export const Route = createFileRoute("/_app/channels/quests")({
  head: () => ({ meta: [{ title: "Quests | Discord" }] }),
  component: QuestsView,
});
