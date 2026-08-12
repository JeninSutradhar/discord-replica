import { createFileRoute } from "@tanstack/react-router";
import { ShopView } from "@/components/discord/ChannelView";

export const Route = createFileRoute("/_app/channels/shop")({
  head: () => ({ meta: [{ title: "Shop | Discord" }] }),
  component: ShopView,
});
