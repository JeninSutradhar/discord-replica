import { createFileRoute } from "@tanstack/react-router";
import { UserSettingsPage } from "@/components/discord/settings/UserSettings";

export const Route = createFileRoute("/_app/settings/$section")({
  head: () => ({ meta: [{ title: "User Settings | Discord" }] }),
  component: SettingsRoute,
});

function SettingsRoute() {
  const { section } = Route.useParams();
  return <UserSettingsPage section={section} />;
}
