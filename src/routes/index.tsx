import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/marketing/LandingPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Discord | Your Place to Talk and Hang Out" },
      {
        name: "description",
        content: "Discord frontend prototype — group chat that's all fun and games.",
      },
    ],
  }),
  component: LandingPage,
});
