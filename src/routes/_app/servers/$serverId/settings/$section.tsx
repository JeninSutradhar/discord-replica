import { createFileRoute } from "@tanstack/react-router";
import { ServerSettingsPage } from "@/components/discord/settings/ServerSettings";

export const Route = createFileRoute("/_app/servers/$serverId/settings/$section")({
  head: () => ({ meta: [{ title: "Server Settings | Discord" }] }),
  component: ServerSettingsRoute,
});

function ServerSettingsRoute() {
  const { serverId, section } = Route.useParams();
  return <ServerSettingsPage serverId={serverId} section={section} />;
}
