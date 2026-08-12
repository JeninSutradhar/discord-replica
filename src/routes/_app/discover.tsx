import { createFileRoute } from "@tanstack/react-router";
import { DiscoverPage } from "@/components/discord/home/DiscoverPage";
import { UserPanel } from "@/components/discord/UserPanel";
import { DmSidebar } from "@/components/discord/Sidebars";

export const Route = createFileRoute("/_app/discover")({
  head: () => ({ meta: [{ title: "Discover | Discord" }] }),
  component: DiscoverRoute,
});

function DiscoverRoute() {
  return (
    <>
      <div className="flex w-60 shrink-0 flex-col bg-dc-sidebar">
        <DmSidebar />
        <UserPanel />
      </div>
      <DiscoverPage />
    </>
  );
}
