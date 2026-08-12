import { createFileRoute } from "@tanstack/react-router";
import { NitroView } from "@/components/discord/ChannelView";

export const Route = createFileRoute("/_app/channels/nitro")({
  head: () => ({ meta: [{ title: "Nitro | Discord" }] }),
  component: NitroView,
});
